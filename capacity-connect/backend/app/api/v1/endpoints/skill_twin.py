"""Skill Twin, gaps, target roles, readiness, recommendations and freshness."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.audit import record_audit
from app.core.errors import ForbiddenError, NotFoundError, ValidationError
from app.core.permissions import CurrentUser, get_current_user, require_admin, require_any, require_student
from app.db.session import get_db
from app.engines.gap import analyze_gaps
from app.engines.readiness import calculate_readiness
from app.engines.recommendations import build_recommendations
from app.engines.scoring import FORMULA as SCORING_FORMULA
from app.models.assessment import Assessment
from app.models.competency import (
    CompetencyRequirement, CourseSkillMapping, JobRole, Skill,
)
from app.models.identity import StudentProfile
from app.models.intelligence import (
    LearningPath, LearningPathItem, Recommendation, SkillEvidence, SkillFreshness,
    SkillScoreHistory, UserSkill,
)
from app.models.learning import Course, Enrollment
from app.schemas.learning import JobRoleIn, RequirementIn, SkillIn, TargetRoleIn
from app.services.evidence_service import (
    recalculate_readiness, requirements_for_role, target_role_id, user_skills_map,
)
from app.services.notifications import notify
from app.engines.freshness import compute_freshness

router = APIRouter(tags=["skill-twin"])


def _skills_view(db: Session, student_id: str) -> list[dict[str, Any]]:
    rows = db.execute(select(UserSkill).where(UserSkill.student_id == student_id)).scalars().all()
    names = {s.id: s.name for s in db.execute(select(Skill)).scalars().all()}
    fresh = {f.skill_id: f for f in db.execute(
        select(SkillFreshness).where(SkillFreshness.student_id == student_id)).scalars().all()}
    out = []
    for r in rows:
        f = fresh.get(r.skill_id)
        out.append({
            "skill_id": r.skill_id, "skill_name": names.get(r.skill_id, r.skill_id),
            "verified_score": r.verified_score, "target_score": r.target_score, "level": r.level,
            "evidence_count": r.evidence_count, "eligible": r.evidence_count > 0 and r.verified_score > 0,
            "last_verified_at": r.last_verified_at.isoformat() if r.last_verified_at else None,
            "freshness": {
                "needs_refresh": bool(f.needs_refresh) if f else False,
                "days_since": f.days_since if f else None,
                "status": compute_freshness(r.skill_id, r.last_verified_at)["status"],
            },
        })
    return sorted(out, key=lambda x: -x["verified_score"])


def _role_context(db: Session, student_id: str) -> tuple[str | None, list[dict[str, Any]]]:
    rid = target_role_id(db, student_id)
    return rid, requirements_for_role(db, rid) if rid else []


@router.get("/skill-twin/me")
def skill_twin(ctx: CurrentUser = Depends(require_any), db: Session = Depends(get_db)):
    skills = _skills_view(db, ctx.id)
    rid, requirements = _role_context(db, ctx.id)
    role = db.get(JobRole, rid) if rid else None
    readiness = calculate_readiness(requirements, user_skills_map(db, ctx.id), role.title if role else "No target role")
    return {
        "student_id": ctx.id, "student_name": ctx.full_name,
        "skills": skills,
        "summary": {
            "verified_competencies": sum(1 for s in skills if s["eligible"]),
            "total_evidence": sum(s["evidence_count"] for s in skills),
            "average_verified_score": round(sum(s["verified_score"] for s in skills) / len(skills), 1) if skills else 0.0,
            "needs_refresh": sum(1 for s in skills if s["freshness"]["needs_refresh"]),
        },
        "target_role": None if not role else {"id": role.id, "title": role.title},
        "readiness_percentage": readiness["readiness_percentage"],
        "scoring_formula": SCORING_FORMULA,
        "verified_only": True,
    }


@router.get("/skill-twin/me/radar")
def radar(ctx: CurrentUser = Depends(require_any), db: Session = Depends(get_db)):
    rid, reqs = _role_context(db, ctx.id)
    skills = _skills_view(db, ctx.id)
    by_id = {s["skill_id"]: s for s in skills}
    axes = []
    for r in reqs or [{"skill_id": s["skill_id"], "skill_name": s["skill_name"], "required_score": s["target_score"]} for s in skills]:
        s = by_id.get(r["skill_id"], {})
        axes.append({"skill_id": r["skill_id"], "skill": r["skill_name"],
                     "current": s.get("verified_score", 0), "target": r["required_score"],
                     "level": s.get("level", "No verified evidence"),
                     "evidence_count": s.get("evidence_count", 0)})
    return {"axes": axes, "target_role_id": rid, "note": "Current values are verified scores only; target values come from competency requirements."}


@router.get("/skill-twin/me/history")
def history(ctx: CurrentUser = Depends(require_any), db: Session = Depends(get_db)):
    rows = db.execute(
        select(SkillScoreHistory).where(SkillScoreHistory.student_id == ctx.id)
        .order_by(SkillScoreHistory.recorded_at.desc()).limit(200)
    ).scalars().all()
    names = {s.id: s.name for s in db.execute(select(Skill)).scalars().all()}
    return {"items": [
        {"id": r.id, "skill_id": r.skill_id, "skill_name": names.get(r.skill_id, r.skill_id),
         "score": r.score, "evidence_count": r.evidence_count, "note": r.note,
         "recorded_at": r.recorded_at.isoformat() if r.recorded_at else None}
        for r in rows
    ]}


@router.get("/skill-twin/me/evidence")
def evidence(limit: int = Query(50, ge=1, le=200), offset: int = Query(0, ge=0),
             ctx: CurrentUser = Depends(require_any), db: Session = Depends(get_db)):
    rows = db.execute(
        select(SkillEvidence).where(SkillEvidence.student_id == ctx.id)
        .order_by(SkillEvidence.verified_at.desc()).limit(limit).offset(offset)
    ).scalars().all()
    names = {s.id: s.name for s in db.execute(select(Skill)).scalars().all()}
    return {"items": [
        {"id": r.id, "skill_id": r.skill_id, "skill_name": names.get(r.skill_id, r.skill_id),
         "source_type": r.source_type, "source_id": r.source_id, "score": r.score,
         "max_score": r.max_score, "summary": r.summary, "status": r.status,
         "verified_at": r.verified_at.isoformat() if r.verified_at else None,
         "is_public": r.is_public}
        for r in rows
    ], "total": len(rows), "limit": limit, "offset": offset}


def _gaps(db: Session, student_id: str) -> dict[str, Any]:
    rid, reqs = _role_context(db, student_id)
    role = db.get(JobRole, rid) if rid else None
    gaps = analyze_gaps(reqs, user_skills_map(db, student_id)) if reqs else []
    return {"target_role": None if not role else {"id": role.id, "title": role.title},
            "gaps": gaps, "formula": "gap = max(0, target − verified); priority = gap × weight / 100",
            "message": "Select a target role to analyse gaps." if not reqs else None}


@router.post("/skill-gap/analyze")
def analyze(ctx: CurrentUser = Depends(require_student), db: Session = Depends(get_db)):
    return _gaps(db, ctx.id)


@router.get("/skill-gap/me")
def my_gaps(ctx: CurrentUser = Depends(require_any), db: Session = Depends(get_db)):
    return _gaps(db, ctx.id)


@router.get("/skills")
def list_skills(ctx: CurrentUser = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.execute(select(Skill).order_by(Skill.name)).scalars().all()
    return {"items": [{"id": s.id, "code": s.code, "name": s.name, "description": s.description} for s in rows]}


@router.get("/job-roles")
def list_job_roles(ctx: CurrentUser = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.execute(select(JobRole).where(JobRole.is_active.is_(True)).order_by(JobRole.title)).scalars().all()
    items = []
    for r in rows:
        reqs = requirements_for_role(db, r.id)
        items.append({"id": r.id, "title": r.title, "description": r.description,
                      "requirements": [{"skill_id": q["skill_id"], "skill_name": q["skill_name"],
                                        "required_score": q["required_score"], "weight": q["weight"]} for q in reqs]})
    return {"items": items}


@router.post("/job-roles", status_code=201)
def create_job_role(payload: JobRoleIn, ctx: CurrentUser = Depends(require_admin), db: Session = Depends(get_db)):
    if db.execute(select(JobRole).where(JobRole.title == payload.title)).scalar_one_or_none():
        raise ValidationError("A job role with this title already exists")
    jr = JobRole(**payload.model_dump())
    db.add(jr)
    record_audit(db, actor_id=ctx.id, action="job_role_created", resource_type="job_role", resource_id=jr.id)
    db.flush()
    return {"id": jr.id, "title": jr.title}


@router.put("/job-roles/{role_id}/requirements")
def set_requirements(role_id: str, payload: list[RequirementIn],
                     ctx: CurrentUser = Depends(require_admin), db: Session = Depends(get_db)):
    jr = db.get(JobRole, role_id)
    if not jr:
        raise NotFoundError("Job role not found")
    if not payload:
        raise ValidationError("At least one competency requirement is needed")
    for p in payload:
        if not db.get(Skill, p.skill_id):
            raise ValidationError(f"Unknown skill {p.skill_id}")
    db.execute(CompetencyRequirement.__table__.delete().where(CompetencyRequirement.job_role_id == role_id))
    for p in payload:
        db.add(CompetencyRequirement(job_role_id=role_id, **p.model_dump()))
    for uid in [r[0] for r in db.execute(
        select(StudentProfile.user_id).where(StudentProfile.target_job_role_id == role_id)).all()]:
        recalculate_readiness(db, uid, trigger="role_requirements_changed")
        notify(db, user_id=uid, type="role", title="Target role requirements changed",
               body="Role readiness has been recalculated with the updated competency requirements.",
               link="/app/role-readiness")
    record_audit(db, actor_id=ctx.id, action="role_requirements_updated", resource_type="job_role",
                 resource_id=role_id, details={"count": len(payload)})
    db.flush()
    return {"job_role_id": role_id, "requirements": [p.model_dump() for p in payload]}


@router.put("/students/me/target-role")
def set_target_role(payload: TargetRoleIn, ctx: CurrentUser = Depends(require_student), db: Session = Depends(get_db)):
    if not db.get(JobRole, payload.job_role_id):
        raise NotFoundError("Job role not found")
    p = db.execute(select(StudentProfile).where(StudentProfile.user_id == ctx.id)).scalar_one_or_none()
    if not p:
        p = StudentProfile(user_id=ctx.id, display_name=ctx.full_name)
        db.add(p)
    p.target_job_role_id = payload.job_role_id
    p.onboarding_completed = True
    db.flush()
    result = recalculate_readiness(db, ctx.id, trigger="target_role_selected")
    record_audit(db, actor_id=ctx.id, action="target_role_selected", resource_type="student",
                 resource_id=ctx.id, details={"job_role_id": payload.job_role_id})
    db.flush()
    return {"job_role_id": payload.job_role_id, "readiness": result}


@router.get("/students/me/role-readiness")
def role_readiness(ctx: CurrentUser = Depends(require_any), db: Session = Depends(get_db)):
    rid, reqs = _role_context(db, ctx.id)
    if not rid:
        return {"selected": False, "message": "Select a target job role to compute readiness."}
    role = db.get(JobRole, rid)
    result = recalculate_readiness(db, ctx.id, trigger="read_api") or calculate_readiness(
        reqs, user_skills_map(db, ctx.id), role.title if role else "target role")
    from app.models.intelligence import RoleReadinessSnapshot
    snap = db.execute(select(RoleReadinessSnapshot).where(
        RoleReadinessSnapshot.student_id == ctx.id, RoleReadinessSnapshot.job_role_id == rid)).scalar_one_or_none()
    return {"selected": True, "job_role": {"id": rid, "title": role.title if role else ""},
            **result, "last_calculated_at": snap.calculated_at.isoformat() if snap else result["last_calculated_at"]}


def _compute_recommendations(db: Session, student_id: str) -> list[dict[str, Any]]:
    _, reqs = _role_context(db, student_id)
    if not reqs:
        return []
    gaps = analyze_gaps(reqs, user_skills_map(db, student_id))
    mappings: dict[str, list[dict[str, Any]]] = {}
    for m, c, s in db.execute(
        select(CourseSkillMapping, Course, Skill)
        .join(Course, Course.id == CourseSkillMapping.course_id)
        .join(Skill, Skill.id == CourseSkillMapping.skill_id)
        .where(Course.status == "published")
    ).all():
        mappings.setdefault(m.skill_id, []).append({
            "course_id": c.id, "course_title": c.title, "projected_gain": m.projected_gain,
            "confidence": m.confidence, "rationale": m.rationale,
        })
    assessments = [
        {"id": a.id, "title": a.title, "skill_id": None, "course_id": a.course_id}
        for a in db.execute(select(Assessment).where(Assessment.is_published.is_(True))).scalars().all()
    ]
    # Prefer assessments whose questions actually cover the gap skill.
    from app.models.assessment import Question
    for a in assessments:
        q = db.execute(select(Question.skill_id).where(Question.assessment_id == a["id"],
                                                        Question.skill_id.isnot(None)).limit(1)).scalar_one_or_none()
        a["skill_id"] = q
    completed = {e.course_id for e in db.execute(
        select(Enrollment).where(Enrollment.student_id == student_id, Enrollment.status == "completed")
    ).scalars().all()}
    recent = {e.course_id for e in db.execute(
        select(Enrollment).where(Enrollment.student_id == student_id, Enrollment.status == "active")
    ).scalars().all()}
    role = db.get(JobRole, target_role_id(db, student_id)) if target_role_id(db, student_id) else None
    return build_recommendations(gaps, mappings, assessments, completed, recent,
                                 role.title if role else "your target role")


@router.get("/recommendations/me")
def my_recommendations(ctx: CurrentUser = Depends(require_any), db: Session = Depends(get_db)):
    rows = db.execute(
        select(Recommendation).where(Recommendation.student_id == ctx.id, Recommendation.status == "active")
        .order_by(Recommendation.priority.desc()).limit(50)
    ).scalars().all()
    if rows:
        return {"items": [
            {"id": r.id, "kind": r.kind, "title": r.title, "explanation": r.explanation,
             "priority": r.priority, "skill_id": r.skill_id, "course_id": r.course_id,
             "assessment_id": r.assessment_id}
            for r in rows
        ], "source": "persisted"}
    return {"items": _compute_recommendations(db, ctx.id), "source": "computed_on_demand"}


@router.post("/recommendations/refresh")
def refresh_recommendations(ctx: CurrentUser = Depends(require_student), db: Session = Depends(get_db)):
    computed = _compute_recommendations(db, ctx.id)
    db.execute(Recommendation.__table__.delete().where(Recommendation.student_id == ctx.id))
    for r in computed:
        db.add(Recommendation(student_id=ctx.id, **{k: r.get(k) for k in
              ("kind", "title", "explanation", "priority", "skill_id", "course_id", "assessment_id")}))
    db.execute(LearningPathItem.__table__.delete().where(
        LearningPathItem.path_id.in_(select(LearningPath.id).where(LearningPath.student_id == ctx.id))))
    db.execute(LearningPath.__table__.delete().where(LearningPath.student_id == ctx.id))
    role_id = target_role_id(db, ctx.id)
    path = LearningPath(student_id=ctx.id, job_role_id=role_id, title="Personalised learning path",
                        rationale="Generated from verified competency gaps, target role requirements and course mappings.")
    db.add(path)
    db.flush()
    for i, r in enumerate([x for x in computed if x.get("course_id")][:6]):
        db.add(LearningPathItem(path_id=path.id, course_id=r["course_id"], skill_id=r.get("skill_id"),
                                order_index=i, reason=r["explanation"]))
    notify(db, user_id=ctx.id, type="recommendation", title="Your learning path was refreshed",
           body=f"{len(computed)} explained recommendations are ready.", link="/app/recommendations")
    db.flush()
    return {"items": computed, "learning_path_id": path.id, "message": "Recommendations regenerated from verified gaps."}


@router.get("/learning-paths/me")
def my_learning_paths(ctx: CurrentUser = Depends(require_any), db: Session = Depends(get_db)):
    paths = db.execute(select(LearningPath).where(LearningPath.student_id == ctx.id)
                       .order_by(LearningPath.generated_at.desc())).scalars().all()
    items = []
    for p in paths:
        its = db.execute(select(LearningPathItem).where(LearningPathItem.path_id == p.id)
                         .order_by(LearningPathItem.order_index)).scalars().all()
        titles = {c.id: c.title for c in db.execute(select(Course)).scalars().all()}
        items.append({"id": p.id, "title": p.title, "rationale": p.rationale,
                      "generated_at": p.generated_at.isoformat() if p.generated_at else None,
                      "items": [{"course_id": i.course_id, "course_title": titles.get(i.course_id),
                                 "skill_id": i.skill_id, "order_index": i.order_index, "reason": i.reason,
                                 "status": i.status} for i in its]})
    return {"items": items}


@router.get("/skills/me/freshness")
def my_freshness(ctx: CurrentUser = Depends(require_any), db: Session = Depends(get_db)):
    rows = db.execute(select(UserSkill).where(UserSkill.student_id == ctx.id)).scalars().all()
    names = {s.id: s.name for s in db.execute(select(Skill)).scalars().all()}
    out = []
    for r in rows:
        from app.models.assessment import Question
        a = db.execute(select(Assessment).join(Question, Question.assessment_id == Assessment.id)
                       .where(Question.skill_id == r.skill_id, Assessment.is_published.is_(True))
                       .limit(1)).scalar_one_or_none()
        f = compute_freshness(r.skill_id, r.last_verified_at, a.id if a else None)
        out.append({**f, "skill_name": names.get(r.skill_id, r.skill_id),
                    "verified_score": r.verified_score,
                    "message": "Freshness is separate from mastery; verified scores are not decayed automatically."})
    return {"items": sorted(out, key=lambda x: (not x["needs_refresh"], x["skill_name"])),
            "threshold_days": 90, "policy": "Freshness flag only; mastery is not decayed automatically"}


@router.post("/skills/{skill_id}/reassess")
def request_reassessment(skill_id: str, ctx: CurrentUser = Depends(require_student), db: Session = Depends(get_db)):
    s = db.get(Skill, skill_id)
    if not s:
        raise NotFoundError("Skill not found")
    from app.models.assessment import Question
    a = db.execute(select(Assessment).join(Question, Question.assessment_id == Assessment.id)
                   .where(Question.skill_id == skill_id, Assessment.is_published.is_(True))
                   .limit(1)).scalar_one_or_none()
    rec = Recommendation(student_id=ctx.id, kind="reassessment",
                         title=f"Short reassessment: {s.name}",
                         explanation="Requested from the skill freshness alert; completing an assessment produces new verified evidence.",
                         priority=0.7, skill_id=skill_id, assessment_id=a.id if a else None)
    db.add(rec)
    notify(db, user_id=ctx.id, type="reassessment", title=f"Reassessment suggested for {s.name}",
           body="Complete the linked assessment to refresh your evidence date.", link="/app/assessments")
    db.flush()
    return {"recommendation_id": rec.id, "assessment_id": a.id if a else None,
            "message": "A short reassessment is recommended. Your verified score is unchanged until new evidence is recorded."}
