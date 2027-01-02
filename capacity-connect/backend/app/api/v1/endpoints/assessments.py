"""Assessments, attempts, adaptive sessions, practical submissions and rubric evaluation."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.audit import record_audit
from app.core.config import settings
from app.core.errors import ConflictError, ForbiddenError, NotFoundError, ValidationError
from app.core.permissions import CurrentUser, get_current_user, require_student, require_trainer
from app.db.session import get_db
from app.models.assessment import (
    AdaptiveAssessmentSession, Assessment, AssessmentAttempt, AssessmentResponse,
    AssessmentResult, GradingRubric, PracticalSubmission, Question, QuestionOption,
    RubricCriterion, RubricEvaluation,
)
from app.models.learning import Course
from app.schemas.assessment import AnswerIn, AssessmentIn, EvaluateIn, QuestionIn, RubricIn
from app.services.assessment_service import (
    answer_question, next_question, question_dict, start_attempt, submit_attempt,
)
from app.services.evaluation_service import evaluate_submission, rubric_view
from app.utils.files import get_bytes, put

router = APIRouter(tags=["assessments"])
SUBMISSION_EXTENSIONS = {".pdf", ".txt", ".md", ".zip", ".py", ".js", ".ts", ".json", ".png", ".jpg", ".jpeg"}


def _get_assessment(db: Session, assessment_id: str) -> Assessment:
    a = db.get(Assessment, assessment_id)
    if not a:
        raise NotFoundError("Assessment not found")
    return a


def _get_attempt(db: Session, attempt_id: str, ctx: CurrentUser) -> AssessmentAttempt:
    a = db.get(AssessmentAttempt, attempt_id)
    if not a:
        raise NotFoundError("Attempt not found")
    if a.student_id != ctx.id and not ctx.is_admin:
        assessment = db.get(Assessment, a.assessment_id)
        course = db.get(Course, assessment.course_id) if assessment and assessment.course_id else None
        if not (ctx.is_trainer and course and course.trainer_id == ctx.id):
            raise ForbiddenError("You may only access your own attempts")
    return a


@router.get("/assessments")
def list_assessments(
    course_id: str | None = None, type: str | None = None,
    limit: int = Query(50, ge=1, le=200), offset: int = Query(0, ge=0),
    ctx: CurrentUser = Depends(get_current_user), db: Session = Depends(get_db),
):
    stmt = select(Assessment).where(Assessment.is_published.is_(True))
    if course_id:
        stmt = stmt.where(Assessment.course_id == course_id)
    if type:
        stmt = stmt.where(Assessment.type == type)
    rows = db.execute(stmt.order_by(Assessment.title).limit(limit).offset(offset)).scalars().all()
    courses = {c.id: c.title for c in db.execute(select(Course)).scalars().all()}
    return {"items": [
        {"id": a.id, "title": a.title, "description": a.description, "type": a.type,
         "course_id": a.course_id, "course_title": courses.get(a.course_id),
         "max_score": a.max_score, "pass_score": a.pass_score, "max_attempts": a.max_attempts,
         "adaptive_enabled": a.adaptive_enabled, "duration_minutes": a.duration_minutes,
         "is_demo": a.is_demo}
        for a in rows
    ], "total": len(rows), "limit": limit, "offset": offset}


@router.get("/assessments/{assessment_id}")
def get_assessment(assessment_id: str, ctx: CurrentUser = Depends(get_current_user), db: Session = Depends(get_db)):
    a = _get_assessment(db, assessment_id)
    questions = db.execute(select(Question).where(Question.assessment_id == a.id).order_by(Question.order_index)).scalars().all()
    include_answers = ctx.is_admin or ctx.is_trainer
    rubric = db.execute(select(GradingRubric).where(GradingRubric.assessment_id == a.id)).scalar_one_or_none()
    return {
        "id": a.id, "title": a.title, "description": a.description, "type": a.type,
        "course_id": a.course_id, "pass_score": a.pass_score, "max_attempts": a.max_attempts,
        "adaptive_enabled": a.adaptive_enabled, "config": a.config,
        "questions": [question_dict(db, q, include_answers=include_answers) for q in questions],
        "rubric": rubric_view(db, rubric) if rubric else None,
        "note": "Answer keys are never sent to students." if not include_answers else "Trainer view includes answer keys.",
    }


@router.post("/assessments", status_code=201)
def create_assessment(payload: AssessmentIn, ctx: CurrentUser = Depends(require_trainer), db: Session = Depends(get_db)):
    if payload.course_id:
        c = db.get(Course, payload.course_id)
        if not c:
            raise NotFoundError("Course not found")
        if not ctx.is_admin and c.trainer_id != ctx.id:
            raise ForbiddenError("You do not own this course")
    data = payload.model_dump(exclude={"questions"})
    qs = payload.questions
    a = Assessment(**data, created_by=ctx.id)
    db.add(a)
    db.flush()
    for i, q in enumerate(qs):
        row = Question(assessment_id=a.id, prompt=q.prompt, type=q.type, difficulty=q.difficulty,
                       points=q.points, skill_id=q.skill_id, hint=q.hint, explanation=q.explanation,
                       order_index=i)
        db.add(row)
        db.flush()
        for j, o in enumerate(q.options):
            db.add(QuestionOption(
                question_id=row.id, label=o.label, is_correct=o.is_correct, order_index=j))
    a.max_score = sum(q.points for q in qs) or 100.0
    record_audit(db, actor_id=ctx.id, action="assessment_created", resource_type="assessment", resource_id=a.id)
    db.flush()
    return {"id": a.id, "title": a.title, "question_count": len(qs), "max_score": a.max_score}


@router.post("/assessments/{assessment_id}/rubric", status_code=201)
def create_rubric(assessment_id: str, payload: RubricIn, ctx: CurrentUser = Depends(require_trainer), db: Session = Depends(get_db)):
    a = _get_assessment(db, assessment_id)
    if db.execute(select(GradingRubric).where(GradingRubric.assessment_id == assessment_id)).scalar_one_or_none():
        raise ConflictError("A rubric already exists for this assessment")
    r = GradingRubric(assessment_id=assessment_id, name=payload.name, description=payload.description,
                      max_score=sum(c.max_score for c in payload.criteria), created_by=ctx.id)
    db.add(r)
    db.flush()
    for i, c in enumerate(payload.criteria):
        db.add(RubricCriterion(rubric_id=r.id, name=c.name, description=c.description,
                               max_score=c.max_score, weight=c.weight, skill_id=c.skill_id, order_index=i))
    record_audit(db, actor_id=ctx.id, action="rubric_created", resource_type="assessment", resource_id=assessment_id)
    db.flush()
    return rubric_view(db, r)


@router.get("/rubrics/{rubric_id}")
def get_rubric(rubric_id: str, ctx: CurrentUser = Depends(get_current_user), db: Session = Depends(get_db)):
    r = db.get(GradingRubric, rubric_id)
    if not r:
        raise NotFoundError("Rubric not found")
    return rubric_view(db, r)


@router.put("/assessments/{assessment_id}/adaptive-rules")
def set_adaptive_rules(assessment_id: str, payload: dict, ctx: CurrentUser = Depends(require_trainer), db: Session = Depends(get_db)):
    a = _get_assessment(db, assessment_id)
    allowed = {"increase_above", "decrease_below", "min_difficulty", "max_difficulty", "max_questions", "hints_on_decrease"}
    for k in payload:
        if k not in allowed:
            raise ValidationError(f"Unknown adaptive rule '{k}'")
    a.config = {**(a.config or {}), **payload}
    record_audit(db, actor_id=ctx.id, action="adaptive_rules_updated", resource_type="assessment",
                 resource_id=assessment_id, details=payload)
    db.flush()
    return {"assessment_id": assessment_id, "config": a.config}


@router.post("/assessments/{assessment_id}/attempts", status_code=201)
def create_attempt(assessment_id: str, ctx: CurrentUser = Depends(require_student), db: Session = Depends(get_db)):
    a = _get_assessment(db, assessment_id)
    if a.type in ("practical", "project"):
        raise ValidationError("Use the practical submission endpoint for this assessment")
    attempt = start_attempt(db, a, ctx.id)
    db.flush()
    return {"id": attempt.id, "attempt_no": attempt.attempt_no, "status": attempt.status,
            "max_score": attempt.max_score, "adaptive": a.adaptive_enabled,
            "next_question": next_question(db, attempt)}


@router.get("/attempts/{attempt_id}")
def get_attempt(attempt_id: str, ctx: CurrentUser = Depends(get_current_user), db: Session = Depends(get_db)):
    a = _get_attempt(db, attempt_id, ctx)
    session = db.execute(select(AdaptiveAssessmentSession).where(
        AdaptiveAssessmentSession.attempt_id == a.id)).scalar_one_or_none()
    return {"id": a.id, "assessment_id": a.assessment_id, "status": a.status,
            "attempt_no": a.attempt_no, "score": a.score, "percentage": a.percentage,
            "next_question": next_question(db, a) if a.status == "in_progress" else None,
            "adaptive_state": None if not session else {
                "current_difficulty": session.current_difficulty,
                "difficulty_history": session.difficulty_history,
                "seen_question_ids": session.seen_question_ids,
                "covered_skill_ids": session.covered_skill_ids,
                "rule_config": session.rule_config,
                "hint_count": session.hint_count,
            }}


@router.get("/attempts/{attempt_id}/next-question")
def get_next_question(attempt_id: str, ctx: CurrentUser = Depends(get_current_user), db: Session = Depends(get_db)):
    a = _get_attempt(db, attempt_id, ctx)
    q = next_question(db, a)
    return {"question": q, "finished": q is None,
            "message": "Assessment coverage complete" if q is None else None}


@router.post("/attempts/{attempt_id}/answer")
def answer(attempt_id: str, payload: AnswerIn, ctx: CurrentUser = Depends(require_student), db: Session = Depends(get_db)):
    a = _get_attempt(db, attempt_id, ctx)
    if a.student_id != ctx.id:
        raise ForbiddenError("You may only answer your own attempts")
    result = answer_question(db, attempt=a, question_id=payload.question_id,
                              selected_ids=payload.selected_option_ids, text_answer=payload.text_answer)
    db.flush()
    return {**result, "next_question": next_question(db, a)}


@router.post("/attempts/{attempt_id}/submit")
def submit(attempt_id: str, ctx: CurrentUser = Depends(require_student), db: Session = Depends(get_db)):
    a = _get_attempt(db, attempt_id, ctx)
    if a.student_id != ctx.id:
        raise ForbiddenError("You may only submit your own attempts")
    result = submit_attempt(db, a)
    record_audit(db, actor_id=ctx.id, action="assessment_submitted", resource_type="attempt", resource_id=a.id,
                 details={"percentage": result.percentage})
    db.flush()
    return {"attempt_id": a.id, "result_id": result.id, "score": result.score,
            "percentage": result.percentage, "passed": result.passed, "breakdown": result.breakdown,
            "message": "Verified evidence was recorded for each competency covered by this attempt."}


@router.get("/attempts/{attempt_id}/result")
def attempt_result(attempt_id: str, ctx: CurrentUser = Depends(get_current_user), db: Session = Depends(get_db)):
    a = _get_attempt(db, attempt_id, ctx)
    r = db.execute(select(AssessmentResult).where(AssessmentResult.attempt_id == a.id)).scalar_one_or_none()
    if not r:
        raise NotFoundError("Result not available until the attempt is submitted")
    responses = db.execute(select(AssessmentResponse).where(AssessmentResponse.attempt_id == a.id)).scalars().all()
    return {"attempt_id": a.id, "score": r.score, "percentage": r.percentage, "passed": r.passed,
            "computed_at": r.computed_at.isoformat() if r.computed_at else None,
            "breakdown": r.breakdown,
            "responses": [{"question_id": x.question_id, "points_awarded": x.points_awarded,
                           "difficulty": x.difficulty, "is_correct": x.is_correct} for x in responses]}


@router.get("/assessments/{assessment_id}/history")
def assessment_history(assessment_id: str, ctx: CurrentUser = Depends(get_current_user), db: Session = Depends(get_db)):
    _get_assessment(db, assessment_id)
    stmt = select(AssessmentAttempt).where(AssessmentAttempt.assessment_id == assessment_id,
                                           AssessmentAttempt.student_id == ctx.id)
    rows = db.execute(stmt.order_by(AssessmentAttempt.started_at.desc())).scalars().all()
    return {"items": [{"id": a.id, "attempt_no": a.attempt_no, "status": a.status,
                       "score": a.score, "percentage": a.percentage, "passed": a.passed,
                       "started_at": a.started_at.isoformat() if a.started_at else None,
                       "submitted_at": a.submitted_at.isoformat() if a.submitted_at else None} for a in rows]}


@router.post("/assessments/{assessment_id}/submissions", status_code=201)
async def create_submission(
    assessment_id: str, title: str = Form(...), description: str = Form(""),
    file: UploadFile = File(...),
    ctx: CurrentUser = Depends(require_student), db: Session = Depends(get_db),
):
    a = _get_assessment(db, assessment_id)
    if a.type not in ("practical", "project"):
        raise ValidationError("This assessment does not accept file submissions")
    data = await file.read()
    if not data:
        raise ValidationError("Uploaded file is empty")
    if len(data) > settings.max_upload_bytes:
        raise ValidationError(f"File exceeds {settings.max_upload_bytes} bytes")
    from pathlib import Path
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in SUBMISSION_EXTENSIONS:
        raise ValidationError(f"Unsupported submission file type '{suffix}'")
    if suffix == ".pdf" and not data.startswith(b"%PDF-"):
        raise ValidationError("Invalid PDF content")
    key, checksum = put(data, file.filename or "submission.bin", subdir=f"submissions/{a.id}")
    s = PracticalSubmission(
        assessment_id=a.id, course_id=a.course_id, student_id=ctx.id, title=title,
        description=description, file_path=key, file_name=file.filename or "submission",
        mime_type=file.content_type or "application/octet-stream", size_bytes=len(data),
        status="submitted", submitted_at=datetime.now(timezone.utc),
    )
    db.add(s)
    record_audit(db, actor_id=ctx.id, action="practical_submission", resource_type="submission", resource_id=s.id)
    db.flush()
    return {"id": s.id, "title": s.title, "file_name": s.file_name, "size_bytes": s.size_bytes,
            "status": s.status, "checksum": checksum,
            "message": "Submitted. Verified evidence is created only after a final rubric evaluation."}


@router.get("/submissions")
def list_submissions(course_id: str | None = None, status: str | None = None,
                     ctx: CurrentUser = Depends(get_current_user), db: Session = Depends(get_db)):
    stmt = select(PracticalSubmission)
    if ctx.is_student and not ctx.is_admin:
        stmt = stmt.where(PracticalSubmission.student_id == ctx.id)
    elif ctx.is_trainer and not ctx.is_admin:
        owned = [c.id for c in db.execute(select(Course).where(Course.trainer_id == ctx.id)).scalars().all()]
        stmt = stmt.where(PracticalSubmission.course_id.in_(owned))
    if course_id:
        stmt = stmt.where(PracticalSubmission.course_id == course_id)
    if status:
        stmt = stmt.where(PracticalSubmission.status == status)
    rows = db.execute(stmt.order_by(PracticalSubmission.submitted_at.desc())).scalars().all()
    return {"items": [
        {"id": s.id, "title": s.title, "description": s.description, "file_name": s.file_name,
         "course_id": s.course_id, "assessment_id": s.assessment_id, "student_id": s.student_id,
         "status": s.status, "final_score": s.final_score, "feedback": s.feedback,
         "submitted_at": s.submitted_at.isoformat() if s.submitted_at else None,
         "evaluated_at": s.evaluated_at.isoformat() if s.evaluated_at else None}
        for s in rows
    ]}


@router.get("/submissions/{submission_id}/file")
def download_submission(submission_id: str, ctx: CurrentUser = Depends(get_current_user), db: Session = Depends(get_db)):
    s = db.get(PracticalSubmission, submission_id)
    if not s:
        raise NotFoundError("Submission not found")
    if s.student_id != ctx.id and not ctx.is_admin:
        c = db.get(Course, s.course_id) if s.course_id else None
        if not (ctx.is_trainer and c and c.trainer_id == ctx.id):
            raise ForbiddenError("Not authorised to download this submission")
    return Response(content=get_bytes(s.file_path), media_type=s.mime_type,
                     headers={"Content-Disposition": f'attachment; filename="{s.file_name}"'})


@router.post("/submissions/{submission_id}/evaluate")
def evaluate(submission_id: str, payload: EvaluateIn,
              ctx: CurrentUser = Depends(require_trainer), db: Session = Depends(get_db)):
    s = db.get(PracticalSubmission, submission_id)
    if not s:
        raise NotFoundError("Submission not found")
    a = db.get(Assessment, s.assessment_id)
    c = db.get(Course, a.course_id) if a and a.course_id else None
    if not ctx.is_admin and (not c or c.trainer_id != ctx.id):
        raise ForbiddenError("Only the course owner may evaluate this submission")
    rubric = db.execute(select(GradingRubric).where(GradingRubric.assessment_id == a.id)).scalar_one_or_none()
    if not rubric:
        raise ValidationError("No grading rubric is configured for this assessment")
    result = evaluate_submission(
        db, submission=s, rubric=rubric, evaluator_id=ctx.id, status=payload.status,
        scores=[x.model_dump() for x in payload.scores], feedback=payload.feedback,
    )
    db.flush()
    return result
