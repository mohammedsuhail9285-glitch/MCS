"""Structured rubric evaluation: draft saves create NO evidence; only final evaluations do."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.audit import record_audit
from app.core.errors import ForbiddenError, NotFoundError, ValidationError
from app.models.assessment import (
    GradingRubric, PracticalSubmission, RubricCriterion, RubricCriterionScore, RubricEvaluation,
)
from app.models.intelligence import SkillEvidence
from app.services.evidence_service import on_evidence_changed, recompute_skill, upsert_evidence
from app.services.notifications import notify


def rubric_view(db: Session, rubric: GradingRubric) -> dict[str, Any]:
    criteria = db.execute(
        select(RubricCriterion).where(RubricCriterion.rubric_id == rubric.id).order_by(RubricCriterion.order_index)
    ).scalars().all()
    return {
        "id": rubric.id, "assessment_id": rubric.assessment_id, "name": rubric.name,
        "description": rubric.description, "max_score": rubric.max_score,
        "criteria": [
            {"id": c.id, "name": c.name, "description": c.description, "max_score": c.max_score,
             "weight": c.weight, "skill_id": c.skill_id, "order_index": c.order_index}
            for c in criteria
        ],
    }


def evaluate_submission(
    db: Session, *, submission: PracticalSubmission, rubric: GradingRubric,
    evaluator_id: str, status: str, scores: list[dict[str, Any]], feedback: str,
) -> dict[str, Any]:
    criteria = db.execute(
        select(RubricCriterion).where(RubricCriterion.rubric_id == rubric.id)
    ).scalars().all()
    by_id = {c.id: c for c in criteria}
    if len(scores) != len(criteria) or {s["criterion_id"] for s in scores} != set(by_id):
        raise ValidationError("Exactly one score is required for every rubric criterion")
    for s in scores:
        c = by_id[s["criterion_id"]]
        if float(s["score"]) < 0 or float(s["score"]) > c.max_score:
            raise ValidationError(f"Score for '{c.name}' must be between 0 and {c.max_score:g}")
    denominator = sum(float(c.max_score) * float(c.weight) for c in criteria)
    numerator = sum(float(s["score"]) * float(by_id[s["criterion_id"]].weight) for s in scores)
    final_score = round(100.0 * numerator / denominator, 1) if denominator else 0.0

    evaluation = db.execute(
        select(RubricEvaluation).where(RubricEvaluation.submission_id == submission.id)
    ).scalar_one_or_none()
    if evaluation and evaluation.status == "final" and status != "final":
        raise ForbiddenError("A finalised evaluation cannot be reverted to draft")
    if not evaluation:
        evaluation = RubricEvaluation(
            submission_id=submission.id, rubric_id=rubric.id, evaluator_id=evaluator_id
        )
        db.add(evaluation)
        db.flush()
    evaluation.status = status
    evaluation.final_score = final_score
    evaluation.feedback = feedback
    evaluation.evaluated_at = datetime.now(timezone.utc) if status == "final" else None
    db.execute(
        RubricCriterionScore.__table__.delete().where(RubricCriterionScore.evaluation_id == evaluation.id)
    )
    for s in scores:
        db.add(RubricCriterionScore(
            evaluation_id=evaluation.id, criterion_id=s["criterion_id"],
            score=float(s["score"]), feedback=s.get("feedback", ""),
        ))
    db.flush()

    created_evidence: list[str] = []
    if status == "final":
        # Re-grading replaces this evaluation's evidence, never duplicates it.
        prefix = f"{evaluation.id}:"
        for ev in db.execute(
            select(SkillEvidence).where(
                SkillEvidence.student_id == submission.student_id,
                SkillEvidence.source_type == "rubric_evaluation",
                SkillEvidence.source_id.like(prefix + "%"),
            )
        ).scalars().all():
            db.delete(ev)
        db.flush()
        per_skill: dict[str, dict[str, float]] = {}
        for c in criteria:
            if not c.skill_id:
                continue
            b = per_skill.setdefault(c.skill_id, {"earned": 0.0, "possible": 0.0, "weight": 0.0})
            s = next(x for x in scores if x["criterion_id"] == c.id)
            b["earned"] += float(s["score"]) * float(c.weight)
            b["possible"] += float(c.max_score) * float(c.weight)
            b["weight"] += float(c.weight)
        for skill_id, totals in per_skill.items():
            normalized = round(100.0 * totals["earned"] / totals["possible"], 2) if totals["possible"] else 0.0
            ev = upsert_evidence(
                db, student_id=submission.student_id, skill_id=skill_id,
                source_type="rubric_evaluation", source_id=f"{evaluation.id}:{skill_id}",
                score=normalized, max_score=100.0,
                summary=f"Final rubric evaluation of '{submission.title}' — {rubric.name} ({final_score:g}/100)",
                verified_by=evaluator_id,
            )
            recompute_skill(db, student_id=submission.student_id, skill_id=skill_id,
                            note=f"Rubric evaluation: {rubric.name}", source_evidence_id=ev.id)
            created_evidence.append(skill_id)
        submission.status = "evaluated"
        submission.final_score = final_score
        submission.feedback = feedback
        submission.evaluated_by = evaluator_id
        submission.evaluated_at = datetime.now(timezone.utc)
        on_evidence_changed(db, submission.student_id, trigger=f"rubric_evaluation:{rubric.name}")
        notify(db, user_id=submission.student_id, type="evaluation", title="Your practical work was evaluated",
               body=f"'{submission.title}' scored {final_score:g}/100. Verified evidence was added to your Skill Twin.",
               link="/app/skill-twin")
        record_audit(db, actor_id=evaluator_id, action="rubric_evaluation_finalised",
                     resource_type="submission", resource_id=submission.id,
                     details={"score": final_score, "skills": created_evidence})
    db.flush()
    return {
        "evaluation_id": evaluation.id, "status": evaluation.status, "final_score": final_score,
        "formula": "100 × Σ(score_i × weight_i) / Σ(max_i × weight_i)",
        "criterion_scores": [
            {"criterion_id": s["criterion_id"], "name": by_id[s["criterion_id"]].name,
             "max_score": by_id[s["criterion_id"]].max_score, "score": float(s["score"]),
             "skill_id": by_id[s["criterion_id"]].skill_id, "feedback": s.get("feedback", "")}
            for s in scores
        ],
        "evidence_created": len(created_evidence),
        "evidence_skill_ids": created_evidence,
        "message": (
            "Draft saved. No skill evidence has been created."
            if status == "draft" else
            f"Evaluation finalised. {len(created_evidence)} verified skill evidence item(s) created; Skill Twin and role readiness recalculated."
        ),
    }
