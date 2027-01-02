"""What-If learning path simulator (read-only with respect to verified records)."""
from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.audit import record_audit
from app.core.errors import NotFoundError, ValidationError
from app.core.permissions import CurrentUser, require_student
from app.db.session import get_db
from app.engines.simulation import simulate
from app.models.competency import CourseSkillMapping, JobRole, Skill
from app.models.intelligence import SimulationSession
from app.models.learning import Course, CourseModule
from app.models.assessment import Assessment
from app.schemas.intelligence import CompareIn, SimulationIn
from app.services.evidence_service import requirements_for_role, target_role_id, user_skills_map

router = APIRouter(prefix="/simulations", tags=["simulations"])


def _context(db: Session, student_id: str, job_role_id: str | None):
    rid = job_role_id or target_role_id(db, student_id)
    if rid and not db.get(JobRole, rid):
        raise ValidationError("Unknown job role")
    reqs = requirements_for_role(db, rid) if rid else []
    role = db.get(JobRole, rid) if rid else None
    mappings = [
        {"course_id": m.course_id, "course_title": c.title, "skill_id": m.skill_id,
         "skill_name": s.name, "projected_gain": m.projected_gain, "confidence": m.confidence,
         "rationale": m.rationale}
        for m, c, s in db.execute(
            select(CourseSkillMapping, Course, Skill)
            .join(Course, Course.id == CourseSkillMapping.course_id)
            .join(Skill, Skill.id == CourseSkillMapping.skill_id)
        ).all()
    ]
    return rid, reqs, role, mappings


def _validate_selections(db: Session, selections: list[dict[str, Any]]) -> None:
    for s in selections:
        if s.get("course_id") and not db.get(Course, s["course_id"]):
            raise ValidationError(f"Unknown course {s['course_id']}")
        if s.get("module_id") and not db.get(CourseModule, s["module_id"]):
            raise ValidationError(f"Unknown module {s['module_id']}")
        if s.get("assessment_id") and not db.get(Assessment, s["assessment_id"]):
            raise ValidationError(f"Unknown assessment {s['assessment_id']}")


@router.get("/catalogue")
def catalogue(ctx: CurrentUser = Depends(require_student), db: Session = Depends(get_db)):
    """Real course→skill mappings and the transparent gain assumptions used in projections."""
    courses = db.execute(select(Course).where(Course.status == "published")).scalars().all()
    out = []
    for c in courses:
        maps = db.execute(
            select(CourseSkillMapping, Skill).join(Skill, Skill.id == CourseSkillMapping.skill_id)
            .where(CourseSkillMapping.course_id == c.id)
        ).all()
        modules = db.execute(select(CourseModule).where(CourseModule.course_id == c.id)).scalars().all()
        assessments = db.execute(select(Assessment).where(Assessment.course_id == c.id)).scalars().all()
        out.append({
            "course_id": c.id, "title": c.title,
            "modules": [{"id": m.id, "title": m.title} for m in modules],
            "assessments": [{"id": a.id, "title": a.title, "type": a.type} for a in assessments],
            "skill_mappings": [{"skill_id": m.skill_id, "skill_name": s.name,
                                "projected_gain": m.projected_gain, "confidence": m.confidence,
                                "rationale": m.rationale} for m, s in maps],
        })
    return {"items": out, "assumption": "gain = declared_gain × confidence × (1 − current/100)",
            "disclaimer": "Declared assumptions, not learned predictions. Projections are not guaranteed and create no verified evidence."}


@router.post("", status_code=201)
def create_simulation(payload: SimulationIn, ctx: CurrentUser = Depends(require_student), db: Session = Depends(get_db)):
    sels = [s.model_dump() for s in payload.selections]
    _validate_selections(db, sels)
    rid, reqs, role, mappings = _context(db, ctx.id, payload.job_role_id)
    if not reqs:
        raise ValidationError("Select a target job role before running a simulation")
    result = simulate(user_skills_map(db, ctx.id), reqs, mappings, sels, role.title if role else "target role")
    session = SimulationSession(
        student_id=ctx.id, name=payload.name, inputs={"selections": sels, "job_role_id": rid},
        projections=result, baseline_readiness=result["baseline_readiness"],
        projected_readiness=result["projected_readiness"],
    )
    db.add(session)
    record_audit(db, actor_id=ctx.id, action="simulation_run", resource_type="simulation",
                 resource_id=session.id, details={"selections": len(sels)})
    db.flush()
    return {"id": session.id, "name": session.name, **result}


@router.get("/{simulation_id}")
def get_simulation(simulation_id: str, ctx: CurrentUser = Depends(require_student), db: Session = Depends(get_db)):
    s = db.get(SimulationSession, simulation_id)
    if not s or (s.student_id != ctx.id and not ctx.is_admin):
        raise NotFoundError("Simulation not found")
    return {"id": s.id, "name": s.name, "inputs": s.inputs, "projections": s.projections,
            "baseline_readiness": s.baseline_readiness, "projected_readiness": s.projected_readiness,
            "created_at": s.created_at.isoformat() if s.created_at else None,
            "disclaimer": s.disclaimer, "persisted": False}


@router.get("/")
def list_simulations(ctx: CurrentUser = Depends(require_student), db: Session = Depends(get_db)):
    rows = db.execute(select(SimulationSession).where(SimulationSession.student_id == ctx.id)
                      .order_by(SimulationSession.created_at.desc()).limit(20)).scalars().all()
    return {"items": [{"id": s.id, "name": s.name, "baseline_readiness": s.baseline_readiness,
                       "projected_readiness": s.projected_readiness,
                       "created_at": s.created_at.isoformat() if s.created_at else None} for s in rows]}


@router.post("/compare")
def compare(payload: CompareIn, ctx: CurrentUser = Depends(require_student), db: Session = Depends(get_db)):
    rid, reqs, role, mappings = _context(db, ctx.id, payload.job_role_id)
    if not reqs:
        raise ValidationError("Select a target job role before comparing paths")
    current = user_skills_map(db, ctx.id)
    paths = []
    for i, raw in enumerate(payload.paths):
        sels = [s.model_dump() for s in raw]
        _validate_selections(db, sels)
        r = simulate(current, reqs, mappings, sels, role.title if role else "target role")
        name = payload.names[i] if i < len(payload.names) else f"Path {i + 1}"
        paths.append({"name": name, "selections": sels,
                      "baseline_readiness": r["baseline_readiness"],
                      "projected_readiness": r["projected_readiness"],
                      "readiness_delta": r["readiness_delta"],
                      "skill_projections": r["skill_projections"],
                      "assumptions": r["assumptions"]})
    record_audit(db, actor_id=ctx.id, action="simulation_compare", resource_type="simulation",
                 details={"paths": len(paths)})
    return {"paths": paths, "recommended": max(paths, key=lambda p: p["projected_readiness"])["name"],
            "disclaimer": "Comparison of declared projections only. Not a guaranteed outcome; no verified records changed.",
            "persisted": False}
