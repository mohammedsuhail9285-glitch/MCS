"""Course documents, grounded Doubt Assistant and trainer content drafts."""
from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, File, Form, Request, UploadFile
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.audit import record_audit
from app.core.errors import ForbiddenError, NotFoundError, ValidationError
from app.core.permissions import CurrentUser, get_current_user, require_course_access, require_trainer
from app.core.rate_limit import enforce_ai
from app.db.session import get_db
from app.models.assessment import Assessment, Question, QuestionOption
from app.models.intelligence import AIContentDraft, DoubtConversation, DoubtMessage, Document, DocumentChunk
from app.models.learning import Course, LearningResource
from app.rag.service import ask, course_chunks, create_draft, index_document
from app.schemas.intelligence import DraftEditIn, DraftIn, DoubtIn
from app.utils.files import get_bytes

router = APIRouter(tags=["rag"])


@router.post("/courses/{course_id}/documents", status_code=201)
async def upload_document(
    course_id: str, title: str = Form(...), file: UploadFile = File(...),
    ctx: CurrentUser = Depends(require_trainer), db: Session = Depends(get_db),
):
    c = db.get(Course, course_id)
    if not c:
        raise NotFoundError("Course not found")
    if not ctx.is_admin and c.trainer_id != ctx.id:
        raise ForbiddenError("Only the course owner may upload materials")
    data = await file.read()
    doc = index_document(db, course_id=course_id, uploaded_by=ctx.id, filename=file.filename or "material.pdf",
                          declared_type=file.content_type or "", data=data, title=title)
    record_audit(db, actor_id=ctx.id, action="document_uploaded", resource_type="document",
                 resource_id=doc.id, details={"course_id": course_id, "status": doc.status})
    db.flush()
    return {"id": doc.id, "title": doc.title, "filename": doc.filename, "mime_type": doc.mime_type,
            "size_bytes": doc.size_bytes, "page_count": doc.page_count, "status": doc.status,
            "checksum": doc.checksum,
            "message": "Indexed with page references. Content is treated as untrusted data."}


@router.get("/courses/{course_id}/documents")
def list_documents(course_id: str, ctx: CurrentUser = Depends(get_current_user), db: Session = Depends(get_db)):
    require_course_access(db, ctx, course_id)
    rows = db.execute(select(Document).where(Document.course_id == course_id)
                      .order_by(Document.created_at.desc())).scalars().all()
    return {"items": [
        {"id": d.id, "title": d.title, "filename": d.filename, "mime_type": d.mime_type,
         "size_bytes": d.size_bytes, "page_count": d.page_count, "status": d.status,
         "uploaded_by": d.uploaded_by, "created_at": d.created_at.isoformat() if d.created_at else None}
        for d in rows
    ]}


@router.get("/documents/{document_id}/download")
def download_document(document_id: str, ctx: CurrentUser = Depends(get_current_user), db: Session = Depends(get_db)):
    d = db.get(Document, document_id)
    if not d:
        raise NotFoundError("Document not found")
    require_course_access(db, ctx, d.course_id)
    return Response(content=get_bytes(d.storage_path), media_type=d.mime_type,
                     headers={"Content-Disposition": f'attachment; filename="{d.filename}"'})


@router.post("/courses/{course_id}/doubt-assistant")
def doubt_assistant(course_id: str, payload: DoubtIn, request: Request,
                    ctx: CurrentUser = Depends(get_current_user), db: Session = Depends(get_db)):
    require_course_access(db, ctx, course_id)
    enforce_ai(request)
    result = ask(db, course_id=course_id, student_id=ctx.id, question=payload.question,
                conversation_id=payload.conversation_id)
    db.flush()
    return result


@router.get("/doubt/conversations")
def conversations(course_id: str | None = None, ctx: CurrentUser = Depends(get_current_user),
                   db: Session = Depends(get_db)):
    stmt = select(DoubtConversation).where(DoubtConversation.student_id == ctx.id)
    if course_id:
        stmt = stmt.where(DoubtConversation.course_id == course_id)
    rows = db.execute(stmt.order_by(DoubtConversation.created_at.desc()).limit(50)).scalars().all()
    return {"items": [{"id": c.id, "course_id": c.course_id, "title": c.title,
                       "created_at": c.created_at.isoformat() if c.created_at else None} for c in rows]}


@router.get("/doubt/conversations/{conversation_id}")
def conversation_detail(conversation_id: str, ctx: CurrentUser = Depends(get_current_user),
                          db: Session = Depends(get_db)):
    c = db.get(DoubtConversation, conversation_id)
    if not c or c.student_id != ctx.id:
        raise NotFoundError("Conversation not found")
    msgs = db.execute(select(DoubtMessage).where(DoubtMessage.conversation_id == c.id)
                      .order_by(DoubtMessage.created_at)).scalars().all()
    return {"id": c.id, "course_id": c.course_id, "title": c.title,
            "messages": [{"role": m.role, "content": m.content, "citations": m.citations,
                          "status": m.status, "created_at": m.created_at.isoformat() if m.created_at else None}
                         for m in msgs]}


@router.post("/trainer/content-drafts", status_code=201)
def create_content_draft(payload: DraftIn, request: Request, ctx: CurrentUser = Depends(require_trainer),
                         db: Session = Depends(get_db)):
    enforce_ai(request)
    c = db.get(Course, payload.course_id)
    if not c:
        raise NotFoundError("Course not found")
    if not ctx.is_admin and c.trainer_id != ctx.id:
        raise ForbiddenError("Only the course owner may draft content")
    d = create_draft(db, trainer_id=ctx.id, course_id=c.id, document_id=payload.document_id,
                     kind=payload.kind, topic=payload.topic)
    record_audit(db, actor_id=ctx.id, action="content_draft_created", resource_type="draft",
                 resource_id=d.id, details={"kind": payload.kind})
    db.flush()
    return {"id": d.id, "kind": d.kind, "status": d.status, "payload": d.payload,
            "sources": d.sources, "is_ai_generated": d.is_ai_generated,
            "message": "Draft created from course material. Trainer approval is required before publishing."}


@router.get("/trainer/content-drafts")
def list_drafts(course_id: str | None = None, ctx: CurrentUser = Depends(require_trainer),
                db: Session = Depends(get_db)):
    stmt = select(AIContentDraft).where(AIContentDraft.trainer_id == ctx.id)
    if course_id:
        stmt = stmt.where(AIContentDraft.course_id == course_id)
    rows = db.execute(stmt.order_by(AIContentDraft.created_at.desc())).scalars().all()
    return {"items": [{"id": d.id, "kind": d.kind, "status": d.status, "course_id": d.course_id,
                       "payload": d.payload, "sources": d.sources,
                       "is_ai_generated": d.is_ai_generated,
                       "created_at": d.created_at.isoformat() if d.created_at else None} for d in rows]}


@router.patch("/trainer/content-drafts/{draft_id}")
def edit_draft(draft_id: str, payload: DraftEditIn, ctx: CurrentUser = Depends(require_trainer),
               db: Session = Depends(get_db)):
    d = db.get(AIContentDraft, draft_id)
    if not d or d.trainer_id != ctx.id:
        raise NotFoundError("Draft not found")
    if d.status != "draft":
        raise ForbiddenError("Only drafts can be edited")
    d.payload = payload.payload
    db.flush()
    return {"id": d.id, "status": d.status, "payload": d.payload, "message": "Draft updated by trainer."}


def _validate_draft(d: AIContentDraft) -> None:
    items = d.payload.get("items", [])
    if not items:
        raise ValidationError("Draft has no items to publish")
    if d.kind == "mcq":
        for i, item in enumerate(items):
            if not item.get("question") or len(item.get("options", [])) < 2:
                raise ValidationError(f"MCQ item {i + 1} needs a question and at least two options")
            ci = item.get("correct_index")
            if not isinstance(ci, int) or ci < 0 or ci >= len(item["options"]):
                raise ValidationError(f"MCQ item {i + 1} has an invalid correct_index")
    elif d.kind == "short_answer":
        for i, item in enumerate(items):
            if not item.get("question"):
                raise ValidationError(f"Short-answer item {i + 1} needs a question")
    elif d.kind in ("flashcard", "summary"):
        for i, item in enumerate(items):
            if not (item.get("front") or item.get("text")):
                raise ValidationError(f"Item {i + 1} is empty")


@router.post("/trainer/content-drafts/{draft_id}/approve")
def approve_draft(draft_id: str, ctx: CurrentUser = Depends(require_trainer), db: Session = Depends(get_db)):
    d = db.get(AIContentDraft, draft_id)
    if not d or d.trainer_id != ctx.id:
        raise NotFoundError("Draft not found")
    if d.status != "draft":
        raise ForbiddenError("This draft has already been reviewed")
    _validate_draft(d)
    from datetime import datetime, timezone
    published: dict[str, Any] = {"kind": d.kind, "item_count": len(d.payload.get("items", []))}
    if d.kind in ("mcq", "short_answer"):
        a = Assessment(course_id=d.course_id, title=f"Trainer-approved draft: {d.kind} ({draft_id[:8]})",
                       description="Published from a trainer-reviewed AI-generated draft.",
                       type="quiz", created_by=ctx.id, is_published=True, max_score=0,
                       config={"origin": "ai_draft", "draft_id": d.id})
        db.add(a)
        db.flush()
        for i, item in enumerate(d.payload["items"]):
            qtype = "mcq" if d.kind == "mcq" else "short_answer"
            q = Question(assessment_id=a.id, prompt=item["question"], type=qtype, difficulty=2,
                         points=10, order_index=i, explanation=item.get("reference_answer", ""))
            db.add(q)
            db.flush()
            a.max_score += 10
            if qtype == "mcq":
                for j, label in enumerate(item["options"]):
                    db.add(QuestionOption(question_id=q.id, label=label,
                                           is_correct=(j == item["correct_index"]), order_index=j))
        published["assessment_id"] = a.id
    else:
        r = LearningResource(course_id=d.course_id,
                             title=f"Trainer-approved {d.kind} ({draft_id[:8]})",
                             type="note", uploaded_by=ctx.id, is_downloadable=True,
                             content="\n\n".join(
                                 (item.get("text") or f"Q: {item.get('front')}\nA: {item.get('back')}")
                                 for item in d.payload["items"]))
        db.add(r)
        db.flush()
        published["resource_id"] = r.id
    d.status = "approved"
    d.reviewed_at = datetime.now(timezone.utc)
    d.review_note = "Trainer approved and published after review"
    record_audit(db, actor_id=ctx.id, action="content_draft_approved", resource_type="draft",
                 resource_id=d.id, details=published)
    db.flush()
    return {"id": d.id, "status": d.status, "published": published,
            "message": "Approved and published. Drafts are never published automatically."}


@router.post("/trainer/content-drafts/{draft_id}/reject")
def reject_draft(draft_id: str, ctx: CurrentUser = Depends(require_trainer), db: Session = Depends(get_db)):
    d = db.get(AIContentDraft, draft_id)
    if not d or d.trainer_id != ctx.id:
        raise NotFoundError("Draft not found")
    if d.status != "draft":
        raise ForbiddenError("This draft has already been reviewed")
    from datetime import datetime, timezone
    d.status = "rejected"
    d.reviewed_at = datetime.now(timezone.utc)
    record_audit(db, actor_id=ctx.id, action="content_draft_rejected", resource_type="draft", resource_id=d.id)
    db.flush()
    return {"id": d.id, "status": d.status, "message": "Draft rejected; nothing was published."}
