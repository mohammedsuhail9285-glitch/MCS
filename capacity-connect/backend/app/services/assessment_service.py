"""Assessment lifecycle: attempt limits, grading, adaptive sessions and verified evidence."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.errors import ConflictError, ForbiddenError, NotFoundError, ValidationError
from app.engines.adaptive import DEFAULT_RULES, choose_next_question, next_difficulty, public_question
from app.models.assessment import (
    AdaptiveAssessmentSession, Assessment, AssessmentAttempt, AssessmentResponse,
    AssessmentResult, Question, QuestionOption,
)
from app.services.evidence_service import evidence_from_assessment


def question_dict(db: Session, q: Question, *, include_answers: bool = False) -> dict[str, Any]:
    opts = db.execute(
        select(QuestionOption).where(QuestionOption.question_id == q.id).order_by(QuestionOption.order_index)
    ).scalars().all()
    d: dict[str, Any] = {
        "id": q.id, "prompt": q.prompt, "type": q.type, "difficulty": q.difficulty,
        "points": q.points, "skill_id": q.skill_id, "hint": q.hint, "explanation": q.explanation,
        "order_index": q.order_index,
        "options": [
            {"id": o.id, "label": o.label, "order_index": o.order_index,
             **({"is_correct": o.is_correct} if include_answers else {})}
            for o in opts
        ],
    }
    return d


def start_attempt(db: Session, assessment: Assessment, student_id: str) -> AssessmentAttempt:
    used = db.scalar(
        select(func.count()).select_from(AssessmentAttempt).where(
            AssessmentAttempt.assessment_id == assessment.id, AssessmentAttempt.student_id == student_id
        )
    ) or 0
    if used >= assessment.max_attempts:
        raise ConflictError(f"Attempt limit reached ({assessment.max_attempts})")
    if not assessment.is_published:
        raise ForbiddenError("This assessment is not published")
    questions = db.execute(select(Question).where(Question.assessment_id == assessment.id)).scalars().all()
    max_score = sum(float(q.points) for q in questions) or 100.0
    attempt = AssessmentAttempt(
        assessment_id=assessment.id, student_id=student_id, attempt_no=used + 1,
        status="in_progress", max_score=max_score,
    )
    db.add(attempt)
    db.flush()
    if assessment.adaptive_enabled:
        db.add(AdaptiveAssessmentSession(
            attempt_id=attempt.id, current_difficulty=3, difficulty_history=[],
            seen_question_ids=[], covered_skill_ids=[], rule_config={**DEFAULT_RULES, **assessment.config},
        ))
    db.flush()
    return attempt


def grade_response(q: dict[str, Any], selected_ids: list[str], text_answer: str) -> tuple[bool | None, float]:
    """Server-side grading. Short answers are matched against configured accepted keywords in config/explanation."""
    if q["type"] == "short_answer":
        expected = (q.get("explanation") or "").strip().lower()
        keywords = [w for w in expected.split() if len(w) > 3][:4]
        answer = text_answer.strip().lower()
        correct = bool(expected and (expected in answer or (keywords and all(k in answer for k in keywords[:2]))))
        return correct, float(q["points"]) if correct else 0.0
    correct_ids = {o["id"] for o in q["options"] if o.get("is_correct")}
    chosen = set(selected_ids)
    if not correct_ids:
        return None, 0.0
    correct = chosen == correct_ids
    return correct, float(q["points"]) if correct else 0.0


def answer_question(
    db: Session, *, attempt: AssessmentAttempt, question_id: str,
    selected_ids: list[str], text_answer: str,
) -> dict[str, Any]:
    if attempt.status != "in_progress":
        raise ConflictError("This attempt has already been submitted")
    q = db.get(Question, question_id)
    if not q or q.assessment_id != attempt.assessment_id:
        raise NotFoundError("Question not found in this assessment")
    existing = db.execute(
        select(AssessmentResponse).where(
            AssessmentResponse.attempt_id == attempt.id, AssessmentResponse.question_id == question_id
        )
    ).scalar_one_or_none()
    if existing:
        raise ConflictError("This question was already answered in this attempt")
    assessment = db.get(Assessment, attempt.assessment_id)
    correct, points = grade_response(question_dict(db, q, include_answers=True), selected_ids, text_answer)
    resp = AssessmentResponse(
        attempt_id=attempt.id, question_id=question_id, selected_option_ids=selected_ids,
        text_answer=text_answer, is_correct=correct, points_awarded=points, difficulty=q.difficulty,
    )
    db.add(resp)
    db.flush()

    result: dict[str, Any] = {"question_id": question_id, "points_awarded": points, "difficulty": q.difficulty}
    if assessment.adaptive_enabled:
        session = db.execute(
            select(AdaptiveAssessmentSession).where(AdaptiveAssessmentSession.attempt_id == attempt.id)
        ).scalar_one()
        total = db.scalar(
            select(func.count()).select_from(AssessmentResponse).where(AssessmentResponse.attempt_id == attempt.id)
        ) or 0
        earned = db.scalar(
            select(func.coalesce(func.sum(AssessmentResponse.points_awarded), 0.0))
            .where(AssessmentResponse.attempt_id == attempt.id)
        ) or 0.0
        # Percentage over points available for answered questions only.
        answered_points = db.scalar(
            select(func.coalesce(func.sum(Question.points), 0.0))
            .join(AssessmentResponse, AssessmentResponse.question_id == Question.id)
            .where(AssessmentResponse.attempt_id == attempt.id)
        ) or 0.0
        pct = 100.0 * float(earned) / float(answered_points) if answered_points else 0.0
        new_d, rule, hint = next_difficulty(session.current_difficulty, pct, session.rule_config)
        history = list(session.difficulty_history or [])
        history.append({"step": total, "percentage": round(pct, 1), "from": session.current_difficulty,
                        "to": new_d, "rule": rule})
        session.current_difficulty = new_d
        session.difficulty_history = history
        session.seen_question_ids = list(session.seen_question_ids or []) + [question_id]
        if q.skill_id:
            covered = list(session.covered_skill_ids or [])
            if q.skill_id not in covered:
                covered.append(q.skill_id)
            session.covered_skill_ids = covered
        session.questions_served = total
        if hint:
            session.hint_count = int(session.hint_count or 0) + 1
        db.flush()
        result.update({"adaptive": True, "running_percentage": round(pct, 1), "new_difficulty": new_d,
                       "rule": rule, "hint_offered": hint})
    return result


def next_question(db: Session, attempt: AssessmentAttempt) -> dict[str, Any] | None:
    assessment = db.get(Assessment, attempt.assessment_id)
    all_q = [question_dict(db, q) for q in db.execute(
        select(Question).where(Question.assessment_id == assessment.id).order_by(Question.order_index)
    ).scalars().all()]
    if assessment.adaptive_enabled:
        s = db.execute(
            select(AdaptiveAssessmentSession).where(AdaptiveAssessmentSession.attempt_id == attempt.id)
        ).scalar_one()
        picked = choose_next_question(
            all_q, list(s.seen_question_ids or []), s.current_difficulty,
            list(s.covered_skill_ids or []), int(s.rule_config.get("max_questions", 10)), s.questions_served,
        )
        return public_question(picked, with_hint=bool(s.hint_count)) if picked else None
    answered = {r.question_id for r in db.execute(
        select(AssessmentResponse).where(AssessmentResponse.attempt_id == attempt.id)
    ).scalars().all()}
    for q in all_q:
        if q["id"] not in answered:
            return public_question(q)
    return None


def submit_attempt(db: Session, attempt: AssessmentAttempt) -> AssessmentResult:
    if attempt.status == "submitted":
        existing = db.execute(
            select(AssessmentResult).where(AssessmentResult.attempt_id == attempt.id)
        ).scalar_one_or_none()
        if existing:
            return existing
    responses = db.execute(
        select(AssessmentResponse).where(AssessmentResponse.attempt_id == attempt.id)
    ).scalars().all()
    if not responses:
        raise ValidationError("Cannot submit an attempt with no answers")
    assessment = db.get(Assessment, attempt.assessment_id)
    earned = sum(float(r.points_awarded or 0) for r in responses)
    pct = round(100.0 * earned / attempt.max_score, 1) if attempt.max_score else 0.0
    passed = pct >= assessment.pass_score
    attempt.status, attempt.score, attempt.percentage, attempt.passed = "submitted", earned, pct, passed
    attempt.submitted_at = datetime.now(timezone.utc)
    breakdown: dict[str, Any] = {}
    for r in responses:
        q = db.get(Question, r.question_id)
        key = q.skill_id or "unmapped"
        b = breakdown.setdefault(key, {"earned": 0.0, "possible": 0.0, "questions": 0})
        b["earned"] += float(r.points_awarded or 0)
        b["possible"] += float(q.points)
        b["questions"] += 1
    result = AssessmentResult(
        attempt_id=attempt.id, student_id=attempt.student_id, assessment_id=attempt.assessment_id,
        score=earned, percentage=pct, passed=passed, breakdown=breakdown,
    )
    db.add(result)
    db.flush()
    evidence_from_assessment(
        db, student_id=attempt.student_id, attempt_id=attempt.id, assessment=assessment,
    )
    return result
