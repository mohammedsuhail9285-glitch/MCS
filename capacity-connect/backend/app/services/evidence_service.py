"""Central transactional service: evidence → verified score → history → freshness → readiness → badges."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.core.audit import record_audit
from app.engines.freshness import compute_freshness
from app.engines.gamification import BADGE_RULES, earned_badge_codes, update_streak
from app.engines.readiness import calculate_readiness
from app.engines.scoring import compute_verified_score
from app.models.assessment import Assessment, AssessmentResponse, Question
from app.models.competency import CompetencyRequirement, Skill
from app.models.engagement import Badge, LearningStreak, UserBadge
from app.models.intelligence import (
    RoleReadinessSnapshot, SkillEvidence, SkillFreshness, SkillScoreHistory, UserSkill,
)
from app.models.identity import StudentProfile
from app.services.notifications import notify


def _utc(dt: datetime | None) -> datetime | None:
    if dt is not None and dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def user_skills_map(db: Session, student_id: str) -> dict[str, dict[str, Any]]:
    rows = db.execute(select(UserSkill).where(UserSkill.student_id == student_id)).scalars().all()
    names = {s.id: s.name for s in db.execute(select(Skill)).scalars().all()}
    return {
        r.skill_id: {
            "skill_id": r.skill_id,
            "skill_name": names.get(r.skill_id, r.skill_id),
            "verified_score": r.verified_score,
            "target_score": r.target_score,
            "level": r.level,
            "evidence_count": r.evidence_count,
            "eligible": r.evidence_count > 0 and r.verified_score > 0,
            "last_verified_at": _utc(r.last_verified_at).isoformat() if r.last_verified_at else None,
            "updated_at": _utc(r.updated_at).isoformat() if r.updated_at else None,
        }
        for r in rows
    }


def requirements_for_role(db: Session, job_role_id: str) -> list[dict[str, Any]]:
    from app.models.competency import JobRole
    role = db.get(JobRole, job_role_id)
    if not role:
        return []
    rows = db.execute(
        select(CompetencyRequirement, Skill)
        .join(Skill, Skill.id == CompetencyRequirement.skill_id)
        .where(CompetencyRequirement.job_role_id == job_role_id)
    ).all()
    return [
        {"skill_id": r.skill_id, "skill_name": s.name, "required_score": r.required_score,
         "weight": r.weight, "role_title": role.title}
        for r, s in rows
    ]


def target_role_id(db: Session, student_id: str) -> str | None:
    profile = db.execute(select(StudentProfile).where(StudentProfile.user_id == student_id)).scalar_one_or_none()
    return profile.target_job_role_id if profile else None


def upsert_evidence(
    db: Session, *, student_id: str, skill_id: str, source_type: str, source_id: str,
    score: float, max_score: float, summary: str, verified_by: str | None,
    is_demo: bool = False,
) -> SkillEvidence:
    existing = db.execute(
        select(SkillEvidence).where(
            SkillEvidence.student_id == student_id, SkillEvidence.skill_id == skill_id,
            SkillEvidence.source_type == source_type, SkillEvidence.source_id == source_id,
        )
    ).scalar_one_or_none()
    if existing:
        existing.score, existing.max_score, existing.summary = score, max_score, summary
        existing.status = "verified"
        db.flush()
        return existing
    row = SkillEvidence(
        student_id=student_id, skill_id=skill_id, source_type=source_type, source_id=source_id,
        score=score, max_score=max_score, summary=summary, verified_by=verified_by,
        status="verified", verified_at=datetime.now(timezone.utc), is_demo=is_demo,
    )
    db.add(row)
    db.flush()
    return row


def recompute_skill(db: Session, *, student_id: str, skill_id: str, note: str, source_evidence_id: str | None = None) -> dict[str, Any]:
    rows = db.execute(
        select(SkillEvidence).where(
            SkillEvidence.student_id == student_id, SkillEvidence.skill_id == skill_id,
            SkillEvidence.status == "verified",
        ).order_by(SkillEvidence.verified_at.desc())
    ).scalars().all()
    data = [
        {"id": r.id, "score": r.score, "max_score": r.max_score, "source_type": r.source_type,
         "verified_at": _utc(r.verified_at), "status": r.status}
        for r in rows
    ]
    computed = compute_verified_score(data)
    us = db.execute(
        select(UserSkill).where(UserSkill.student_id == student_id, UserSkill.skill_id == skill_id)
    ).scalar_one_or_none()
    if not us:
        us = UserSkill(student_id=student_id, skill_id=skill_id)
        db.add(us)
    us.verified_score = computed["verified_score"]
    us.level = computed["level"]
    us.evidence_count = computed["evidence_count"]
    us.last_verified_at = computed["last_verified_at"]
    us.computation = computed["computation"]
    req = db.execute(
        select(CompetencyRequirement.required_score)
        .join(StudentProfile, StudentProfile.target_job_role_id == CompetencyRequirement.job_role_id)
        .where(StudentProfile.user_id == student_id, CompetencyRequirement.skill_id == skill_id)
    ).scalar_one_or_none()
    us.target_score = float(req) if req else 80.0
    db.add(SkillScoreHistory(
        student_id=student_id, skill_id=skill_id, score=us.verified_score,
        evidence_count=us.evidence_count, source_evidence_id=source_evidence_id, note=note,
    ))
    fresh = compute_freshness(skill_id, computed["last_verified_at"], recommended_assessment_id=None)
    fr = db.execute(
        select(SkillFreshness).where(SkillFreshness.student_id == student_id, SkillFreshness.skill_id == skill_id)
    ).scalar_one_or_none()
    if not fr:
        fr = SkillFreshness(student_id=student_id, skill_id=skill_id)
        db.add(fr)
    fr.last_verified_at = computed["last_verified_at"]
    fr.days_since = fresh["days_since"] or 0
    fr.needs_refresh = fresh["needs_refresh"]
    db.flush()
    return computed


def refresh_gamification(db: Session, student_id: str) -> list[str]:
    """Award only verified-outcome badges. Unique constraint prevents farming."""
    for b in BADGE_RULES:
        if not db.execute(select(Badge).where(Badge.code == b["code"])).scalar_one_or_none():
            db.add(Badge(code=b["code"], name=b["name"], description=b["description"], criteria={"type": "verified_outcome"}))
    db.flush()
    all_skills = db.execute(select(UserSkill).where(UserSkill.student_id == student_id)).scalars().all()
    evidence_dates = [(_utc(r.verified_at)).date().isoformat() for r in db.execute(
        select(SkillEvidence).where(SkillEvidence.student_id == student_id, SkillEvidence.status == "verified")
    ).scalars().all()]
    streak_row = db.execute(select(LearningStreak).where(LearningStreak.user_id == student_id)).scalar_one_or_none()
    if not streak_row:
        streak_row = LearningStreak(user_id=student_id)
        db.add(streak_row)
    streak = update_streak(list(streak_row.qualified_days or []) + evidence_dates, datetime.now(timezone.utc).date().isoformat())
    streak_row.current_streak = streak["current_streak"]
    streak_row.longest_streak = streak["longest_streak"]
    streak_row.qualified_days = streak["qualified_days"]
    streak_row.last_activity_date = datetime.now(timezone.utc).date().isoformat()
    stats = {
        "evidence_count": sum(s.evidence_count for s in all_skills),
        "verified_skill_count": sum(1 for s in all_skills if s.evidence_count > 0),
        "max_score": max([s.verified_score for s in all_skills], default=0),
        "current_streak": streak_row.current_streak,
    }
    awarded: list[str] = []
    for code in earned_badge_codes(stats):
        badge = db.execute(select(Badge).where(Badge.code == code)).scalar_one()
        exists = db.execute(select(UserBadge).where(UserBadge.user_id == student_id, UserBadge.badge_id == badge.id)).scalar_one_or_none()
        if not exists:
            db.add(UserBadge(user_id=student_id, badge_id=badge.id))
            awarded.append(code)
            notify(db, user_id=student_id, type="badge", title=f"Badge earned: {badge.name}",
                   body=badge.description, link="/app/gamification")
    db.flush()
    return awarded


def recalculate_readiness(db: Session, student_id: str, trigger: str = "evidence_change") -> dict[str, Any] | None:
    role_id = target_role_id(db, student_id)
    if not role_id:
        return None
    requirements = requirements_for_role(db, role_id)
    result = calculate_readiness(requirements, user_skills_map(db, student_id),
                                 requirements[0]["role_title"] if requirements else "target role")
    snapshot = db.execute(
        select(RoleReadinessSnapshot).where(
            RoleReadinessSnapshot.student_id == student_id, RoleReadinessSnapshot.job_role_id == role_id
        )
    ).scalar_one_or_none()
    if not snapshot:
        snapshot = RoleReadinessSnapshot(student_id=student_id, job_role_id=role_id)
        db.add(snapshot)
    snapshot.readiness_percentage = result["readiness_percentage"]
    snapshot.result = result
    snapshot.trigger = trigger
    snapshot.calculated_at = datetime.now(timezone.utc)
    db.flush()
    return result


def on_evidence_changed(db: Session, student_id: str, trigger: str) -> None:
    """Single transaction hook used after assessments and rubric evaluations."""
    refresh_gamification(db, student_id)
    recalculate_readiness(db, student_id, trigger=trigger)
    notify(db, user_id=student_id, type="skill_update", title="Your Skill Twin was updated",
           body=f"New verified evidence recorded ({trigger}). Role readiness was recalculated.",
           link="/app/skill-twin")


def evidence_from_assessment(db: Session, *, student_id: str, attempt_id: str, assessment: Assessment) -> list[str]:
    """One evidence row per skill covered by the submitted attempt."""
    rows = db.execute(
        select(Question, AssessmentResponse)
        .join(AssessmentResponse, AssessmentResponse.question_id == Question.id)
        .where(AssessmentResponse.attempt_id == attempt_id, Question.skill_id.isnot(None))
    ).all()
    by_skill: dict[str, dict[str, float]] = {}
    for q, resp in rows:
        b = by_skill.setdefault(q.skill_id, {"earned": 0.0, "possible": 0.0})
        b["earned"] += float(resp.points_awarded or 0)
        b["possible"] += float(q.points or 0)
    created: list[str] = []
    for skill_id, totals in by_skill.items():
        if totals["possible"] <= 0:
            continue
        normalized = round(100.0 * totals["earned"] / totals["possible"], 2)
        ev = upsert_evidence(
            db, student_id=student_id, skill_id=skill_id,
            source_type="adaptive_quiz" if assessment.adaptive_enabled else "assessment",
            source_id=f"{attempt_id}:{skill_id}", score=normalized, max_score=100.0,
            summary=f"Assessment '{assessment.title}' ({totals['earned']:g}/{totals['possible']:g} points on mapped questions)",
            verified_by=None, is_demo=bool(assessment.is_demo),
        )
        recompute_skill(db, student_id=student_id, skill_id=skill_id,
                        note=f"Assessment result for {assessment.title}", source_evidence_id=ev.id)
        created.append(skill_id)
    if created:
        on_evidence_changed(db, student_id, trigger=f"assessment:{assessment.title}")
    return created
