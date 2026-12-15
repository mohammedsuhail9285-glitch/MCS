"""Trainer dashboards, cohort heatmap, matching and early intervention."""
from __future__ import annotations

import csv
import io
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.audit import record_audit
from app.core.errors import ForbiddenError, NotFoundError, ValidationError
from app.core.permissions import CurrentUser, get_current_user, require_admin, require_any, require_trainer
from app.db.session import get_db
from app.engines.gamification import update_streak  # noqa: F401 (documented dependency for activity rules)
from app.engines.intervention import detect_flags
from app.engines.matching import score_trainers
from app.models.assessment import Assessment, AssessmentAttempt, AssessmentResult, PracticalSubmission
from app.models.competency import CompetencyRequirement, Skill
from app.models.identity import (
    Cohort, CohortMember, StudentProfile, TrainerExpertise, TrainerProfile, User,
)
from app.models.intelligence import (
    EarlyInterventionFlag, SkillFreshness, TrainerAssignment, TrainerMatchingRequest, UserSkill,
)
from app.models.learning import Course, Enrollment
from app.api.v1.endpoints.skill_twin import _skills_view

router = APIRouter(tags=["trainer"])


def _visible_student_ids(db: Session, ctx: CurrentUser) -> set[str]:
    if ctx.is_admin:
        return {r[0] for r in db.execute(select(StudentProfile.user_id)).all()}
    cohort_ids = [c.id for c in db.execute(select(Cohort).where(Cohort.trainer_id == ctx.id)).scalars().all()]
    ids = {r[0] for r in db.execute(
        select(CohortMember.student_id).where(CohortMember.cohort_id.in_(cohort_ids))).all()}
    owned = [c.id for c in db.execute(select(Course).where(Course.trainer_id == ctx.id)).scalars().all()]
    ids |= {r[0] for r in db.execute(
        select(Enrollment.student_id).where(Enrollment.course_id.in_(owned))).all()}
    return ids


@router.get("/trainer/dashboard")
def dashboard(ctx: CurrentUser = Depends(require_trainer), db: Session = Depends(get_db)):
    course_ids = [c.id for c in db.execute(select(Course).where(Course.trainer_id == ctx.id)).scalars().all()]
    pending = db.scalar(select(func.count()).select_from(PracticalSubmission).where(
        PracticalSubmission.course_id.in_(course_ids), PracticalSubmission.status == "submitted")) or 0
    evaluated = db.scalar(select(func.count()).select_from(PracticalSubmission).where(
        PracticalSubmission.course_id.in_(course_ids), PracticalSubmission.status == "evaluated")) or 0
    return {
        "courses_owned": len(course_ids),
        "learners": len(_visible_student_ids(db, ctx)),
        "pending_submissions": pending,
        "evaluated_submissions": evaluated,
        "cohorts": db.scalar(select(func.count()).select_from(Cohort).where(Cohort.trainer_id == ctx.id)) or 0,
        "open_interventions": db.scalar(select(func.count()).select_from(EarlyInterventionFlag).where(
            EarlyInterventionFlag.status == "open")) or 0,
        "source": "Live database queries scoped to the trainer's courses and cohorts",
    }


@router.get("/trainer/cohorts")
def cohorts(ctx: CurrentUser = Depends(require_trainer), db: Session = Depends(get_db)):
    stmt = select(Cohort)
    if not ctx.is_admin:
        stmt = stmt.where(Cohort.trainer_id == ctx.id)
    rows = db.execute(stmt.order_by(Cohort.name)).scalars().all()
    return {"items": [{"id": c.id, "name": c.name, "institution_id": c.institution_id,
                       "trainer_id": c.trainer_id,
                       "member_count": db.scalar(select(func.count()).select_from(CohortMember).where(
                           CohortMember.cohort_id == c.id)) or 0} for c in rows]}


def _heatmap(db: Session, ctx: CurrentUser, cohort_id: str | None, course_id: str | None,
             skill_id: str | None, sort: str) -> dict[str, Any]:
    if cohort_id:
        cohort = db.get(Cohort, cohort_id)
        if not cohort:
            raise NotFoundError("Cohort not found")
        if not ctx.is_admin and cohort.trainer_id != ctx.id:
            raise ForbiddenError("This cohort is not assigned to you")
        student_ids = [r[0] for r in db.execute(
            select(CohortMember.student_id).where(CohortMember.cohort_id == cohort_id)).all()]
    elif course_id:
        c = db.get(Course, course_id)
        if not c:
            raise NotFoundError("Course not found")
        if not ctx.is_admin and c.trainer_id != ctx.id:
            raise ForbiddenError("You do not own this course")
        student_ids = [r[0] for r in db.execute(
            select(Enrollment.student_id).where(Enrollment.course_id == course_id)).all()]
    else:
        student_ids = sorted(_visible_student_ids(db, ctx))
    visible = _visible_student_ids(db, ctx)
    student_ids = [s for s in student_ids if s in visible]
    skills = db.execute(select(Skill).order_by(Skill.name)).scalars().all()
    if skill_id:
        skills = [s for s in skills if s.id == skill_id]
    users = {u.id: u for u in db.execute(select(User).where(User.id.in_(student_ids))).scalars().all()} if student_ids else {}
    rows = []
    for sid in student_ids:
        us = {x.skill_id: x for x in db.execute(
            select(UserSkill).where(UserSkill.student_id == sid)).scalars().all()}
        fr = {x.skill_id: x for x in db.execute(
            select(SkillFreshness).where(SkillFreshness.student_id == sid)).scalars().all()}
        cells = []
        for s in skills:
            u = us.get(s.id)
            score = u.verified_score if u else 0.0
            count = u.evidence_count if u else 0
            fresh = fr.get(s.id)
            status = ("missing_evidence" if count == 0 else
                      "needs_refresh" if fresh and fresh.needs_refresh else
                      "strong" if score >= 80 else "developing" if score >= 50 else "critical_gap")
            cells.append({"skill_id": s.id, "skill_name": s.name, "score": score,
                          "evidence_count": count, "freshness": bool(fresh and fresh.needs_refresh),
                          "status": status})
        rows.append({"student_id": sid, "student_name": users[sid].full_name if sid in users else "",
                     "cells": cells,
                     "average_score": round(sum(c["score"] for c in cells) / len(cells), 1) if cells else 0.0})
    if sort == "name":
        rows.sort(key=lambda r: r["student_name"])
    elif sort == "score_asc":
        rows.sort(key=lambda r: r["average_score"])
    else:
        rows.sort(key=lambda r: -r["average_score"])
    return {"cohort_id": cohort_id, "course_id": course_id,
            "columns": [{"skill_id": s.id, "skill_name": s.name} for s in skills],
            "rows": rows,
            "legend": {"strong": "≥80 verified", "developing": "50–79", "critical_gap": "<50",
                       "missing_evidence": "no verified evidence", "needs_refresh": "≥90 days since verification"}}


@router.get("/trainer/heatmap")
def all_heatmap(course_id: str | None = None, skill_id: str | None = None, sort: str = "score_desc",
                ctx: CurrentUser = Depends(require_trainer), db: Session = Depends(get_db)):
    """Aggregate heatmap over every learner visible to the authenticated trainer."""
    return _heatmap(db, ctx, None, course_id, skill_id, sort)


@router.get("/trainer/cohorts/{cohort_id}/heatmap")
def cohort_heatmap(cohort_id: str, skill_id: str | None = None, sort: str = "score_desc",
                   ctx: CurrentUser = Depends(require_trainer), db: Session = Depends(get_db)):
    return _heatmap(db, ctx, cohort_id, None, skill_id, sort)


@router.get("/trainer/heatmap/export")
def export_heatmap(cohort_id: str | None = None, course_id: str | None = None,
                   skill_id: str | None = None, ctx: CurrentUser = Depends(require_trainer),
                   db: Session = Depends(get_db)):
    data = _heatmap(db, ctx, cohort_id, course_id, skill_id, "name")
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["student_id", "student_name"] + [c["skill_name"] for c in data["columns"]])
    for r in data["rows"]:
        w.writerow([r["student_id"], r["student_name"]] +
                   [f"{c['score']:g} ({c['status']})" for c in r["cells"]])
    record_audit(db, actor_id=ctx.id, action="heatmap_exported", resource_type="cohort",
                 resource_id=cohort_id or course_id or "all")
    return Response(content=buf.getvalue(), media_type="text/csv",
                     headers={"Content-Disposition": 'attachment; filename="cohort-heatmap.csv"'})


@router.get("/trainer/students/{student_id}/skill-twin")
def student_skill_twin(student_id: str, ctx: CurrentUser = Depends(require_trainer),
                         db: Session = Depends(get_db)):
    if student_id not in _visible_student_ids(db, ctx):
        raise ForbiddenError("This learner is not in your assigned cohort or courses")
    return {"student_id": student_id, "skills": _skills_view(db, student_id),
            "note": "Read-only trainer view; private assessment responses are not exposed."}


@router.post("/trainer/matching/requests", status_code=201)
def create_matching_request(payload: dict, ctx: CurrentUser = Depends(require_any), db: Session = Depends(get_db)):
    student_id = payload.get("student_id", ctx.id)
    if student_id != ctx.id and not ctx.is_admin:
        raise ForbiddenError("You may only create a matching request for yourself")
    r = TrainerMatchingRequest(student_id=student_id, skill_id=payload.get("skill_id"),
                                course_id=payload.get("course_id"), created_by=ctx.id, status="open")
    db.add(r)
    record_audit(db, actor_id=ctx.id, action="matching_request_created", resource_type="matching",
                 resource_id=r.id)
    db.flush()
    return {"id": r.id, "status": r.status, "message": "Matching request created."}


@router.get("/trainer/matching/requests/{request_id}")
def matching_results(request_id: str, ctx: CurrentUser = Depends(require_any), db: Session = Depends(get_db)):
    r = db.get(TrainerMatchingRequest, request_id)
    if not r:
        raise NotFoundError("Matching request not found")
    if r.student_id != ctx.id and not ctx.is_admin and not ctx.is_trainer:
        raise ForbiddenError("Not authorised to view this request")
    from app.engines.gap import analyze_gaps
    from app.services.evidence_service import requirements_for_role, target_role_id, user_skills_map
    rid = target_role_id(db, r.student_id)
    gaps = analyze_gaps(requirements_for_role(db, rid) if rid else [],
                        user_skills_map(db, r.student_id))
    gap_ids = [g["skill_id"] for g in gaps if g["status"] != "met"]
    if r.skill_id:
        gap_ids = [r.skill_id]
    trainers = []
    for t in db.execute(select(TrainerProfile)).scalars().all():
        u = db.get(User, t.user_id)
        exp = {e.skill_id: e.level for e in db.execute(
            select(TrainerExpertise).where(TrainerExpertise.trainer_id == t.user_id)).scalars().all()}
        course_ids = [c.id for c in db.execute(select(Course).where(Course.trainer_id == t.user_id)).scalars().all()]
        trainers.append({"id": t.user_id, "name": u.full_name if u else "", "is_approved": t.is_approved,
                          "availability": t.availability, "capacity": t.capacity, "max_capacity": 12,
                          "expertise": exp, "course_ids": course_ids})
    matches = score_trainers(gap_ids, trainers, r.course_id)[:5]
    existing = {a.trainer_id: a for a in db.execute(
        select(TrainerAssignment).where(TrainerAssignment.request_id == r.id)).scalars().all()}
    for m in matches:
        if m["trainer_id"] in existing:
            a = existing[m["trainer_id"]]
            a.score, a.explanation, a.breakdown = m["score"], m["explanation"], m["breakdown"]
        else:
            db.add(TrainerAssignment(request_id=r.id, trainer_id=m["trainer_id"], score=m["score"],
                                     explanation=m["explanation"], breakdown=m["breakdown"]))
    db.flush()
    return {"request_id": r.id, "gap_skill_ids": gap_ids, "matches": matches,
            "weights": {"expertise": 0.4, "availability": 0.2, "capacity": 0.2, "specialisation": 0.2}}


@router.get("/trainer/interventions")
def interventions(refresh: bool = False, ctx: CurrentUser = Depends(require_trainer),
                   db: Session = Depends(get_db)):
    student_ids = sorted(_visible_student_ids(db, ctx))
    if refresh:
        for sid in student_ids:
            attempts = db.execute(select(AssessmentAttempt, AssessmentResult)
                                 .join(AssessmentResult, AssessmentResult.attempt_id == AssessmentAttempt.id)
                                 .where(AssessmentAttempt.student_id == sid)).all()
            fails: dict[str, int] = {}
            for a, res in attempts:
                if not res.passed:
                    key = a.assessment_id
                    fails[key] = fails.get(key, 0) + 1
            scores = [r[0] for r in db.execute(
                select(UserSkill.verified_score).where(UserSkill.student_id == sid)).all()]
            declining = {"overall": scores[0] - scores[-1]} if len(scores) > 2 and scores[0] > scores[-1] else {}
            last = db.execute(select(func.max(AssessmentAttempt.submitted_at)).where(
                AssessmentAttempt.student_id == sid)).scalar()
            inactive = (datetime.now(timezone.utc) - (last.replace(tzinfo=timezone.utc) if last and last.tzinfo is None else last)).days if last else 999
            unfinished = [c.title for c, e in db.execute(
                select(Course, Enrollment).join(Enrollment, Enrollment.course_id == Course.id)
                .where(Enrollment.student_id == sid, Enrollment.status == "active")).all()]
            flags = detect_flags({"repeated_failures": fails, "declining_scores": declining,
                                  "inactive_days": inactive, "uncompleted_courses": unfinished,
                                  "missed_milestones": []})
            for f in flags:
                exists = db.execute(select(EarlyInterventionFlag).where(
                    EarlyInterventionFlag.student_id == sid, EarlyInterventionFlag.signal == f["signal"],
                    EarlyInterventionFlag.status == "open")).scalar_one_or_none()
                if not exists:
                    db.add(EarlyInterventionFlag(student_id=sid, **f))
        record_audit(db, actor_id=ctx.id, action="interventions_refreshed", resource_type="cohort")
        db.flush()
    rows = db.execute(select(EarlyInterventionFlag).where(
        EarlyInterventionFlag.student_id.in_(student_ids),
        EarlyInterventionFlag.status == "open").order_by(EarlyInterventionFlag.created_at.desc())).scalars().all()
    users = {u.id: u.full_name for u in db.execute(select(User)).scalars().all()}
    return {"items": [{"id": f.id, "student_id": f.student_id, "student_name": users.get(f.student_id),
                       "signal": f.signal, "detail": f.detail, "recommendation": f.recommendation,
                       "status": f.status, "created_at": f.created_at.isoformat() if f.created_at else None}
                      for f in rows],
            "note": "Signals are based on observable learning activity only; no personal or psychological judgments."}
