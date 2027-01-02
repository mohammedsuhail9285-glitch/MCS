"""Course-grounded RAG orchestration and extractive AI draft generation."""
from __future__ import annotations

import re
import time
from pathlib import Path
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.errors import ForbiddenError, NotFoundError, ValidationError
from app.models.intelligence import (
    AIContentDraft, AIOperation, DoubtConversation, DoubtMessage, Document,
    DocumentChunk, DocumentEmbedding,
)
from app.rag.chunking import chunk_pages
from app.rag.embeddings import embed
from app.rag.extraction import extract_pages, validate_upload
from app.rag.generation import grounded_answer
from app.rag.retrieval import build_citations, rank_chunks
from app.utils.files import get, put


def index_document(
    db: Session, *, course_id: str, uploaded_by: str, filename: str, declared_type: str,
    data: bytes, title: str | None = None, lesson_id: str | None = None, is_demo: bool = False,
) -> Document:
    suffix = validate_upload(filename, declared_type, data)
    key, checksum = put(data, filename, subdir=f"courses/{course_id}")
    doc = Document(
        course_id=course_id, lesson_id=lesson_id, title=(title or filename)[:240],
        filename=filename, mime_type=declared_type or suffix, size_bytes=len(data),
        storage_path=key, checksum=checksum, uploaded_by=uploaded_by, status="processing", is_demo=is_demo,
    )
    db.add(doc)
    db.flush()
    pages = extract_pages(get(key), suffix) if not key.startswith("s3://") else []
    # For S3, extraction uses the in-memory bytes through a temporary file.
    if key.startswith("s3://"):
        import tempfile
        with tempfile.NamedTemporaryFile(suffix=suffix, delete=True) as tmp:
            tmp.write(data)
            tmp.flush()
            pages = extract_pages(Path(tmp.name), suffix)  # noqa: F821
    if not pages:
        doc.status = "no_text"
        db.flush()
        return doc
    chunks = chunk_pages(pages, doc.title)
    for c in chunks:
        row = DocumentChunk(
            document_id=doc.id, course_id=course_id, chunk_index=c["chunk_index"],
            page_number=c["page_number"], text=c["text"], token_count=c["token_count"],
            source_label=c["source_label"], untrusted=True, injection_tags=c["injection_tags"],
        )
        db.add(row)
        db.flush()
        db.add(DocumentEmbedding(
            chunk_id=row.id, course_id=course_id,
            model=settings.rag_embedding_backend, dim=settings.rag_embedding_dim,
            vector=embed(c["text"]),
        ))
    doc.page_count = max(p.page_number for p in pages)
    doc.status = "indexed"
    db.add(AIOperation(
        kind="document_index", actor_id=uploaded_by, course_id=course_id,
        model=f"embedding:{settings.rag_embedding_backend}", status="ok",
        chunks_retrieved=len(chunks), metadata={"document_id": doc.id, "pages": doc.page_count},
    ))
    db.flush()
    return doc


def course_chunks(db: Session, course_id: str, document_id: str | None = None) -> list[dict[str, Any]]:
    stmt = (
        select(DocumentChunk, DocumentEmbedding, Document)
        .join(DocumentEmbedding, DocumentEmbedding.chunk_id == DocumentChunk.id)
        .join(Document, Document.id == DocumentChunk.document_id)
        .where(DocumentChunk.course_id == course_id, Document.status == "indexed")
    )
    if document_id:
        stmt = stmt.where(Document.id == document_id)
    rows = db.execute(stmt).all()
    return [
        {
            "id": chunk.id, "document_id": doc.id, "document_title": doc.title,
            "page_number": chunk.page_number, "chunk_index": chunk.chunk_index,
            "text": chunk.text, "source_label": chunk.source_label,
            "vector": emb.vector, "injection_tags": chunk.injection_tags,
        }
        for chunk, emb, doc in rows
    ]


def ask(
    db: Session, *, course_id: str, student_id: str, question: str, conversation_id: str | None = None,
) -> dict[str, Any]:
    started = time.monotonic()
    chunks = course_chunks(db, course_id)
    ranked = rank_chunks(question, chunks)
    citations = build_citations(ranked)
    result = grounded_answer(question, ranked, citations)

    if conversation_id:
        conv = db.get(DoubtConversation, conversation_id)
        if not conv or conv.student_id != student_id or conv.course_id != course_id:
            raise ForbiddenError("Conversation does not belong to you")
    else:
        conv = DoubtConversation(course_id=course_id, student_id=student_id, title=question[:200])
        db.add(conv)
        db.flush()
    db.add(DoubtMessage(conversation_id=conv.id, role="user", content=question, citations=[], status="question"))
    db.add(DoubtMessage(
        conversation_id=conv.id, role="assistant", content=result["answer"],
        citations=citations, status=result["status"],
    ))
    db.add(AIOperation(
        kind="doubt_assistant", actor_id=student_id, course_id=course_id,
        model=settings.llm_provider if settings.llm_provider != "none" else "local-retrieval",
        status=result["status"], chunks_retrieved=len(ranked),
        latency_ms=int((time.monotonic() - started) * 1000),
        metadata={"question_chars": len(question), "mode": result["mode"]},
    ))
    db.flush()
    return {**result, "conversation_id": conv.id}


def _sentences(text: str) -> list[str]:
    return [s.strip() for s in re.split(r"(?<=[.!?])\s+", text) if len(s.strip()) > 25]


def create_draft(
    db: Session, *, trainer_id: str, course_id: str, document_id: str | None,
    kind: str, topic: str,
) -> AIContentDraft:
    chunks = course_chunks(db, course_id, document_id)
    if not chunks:
        raise ValidationError("No indexed course material is available to ground a draft")
    ranked = rank_chunks(topic or "key concepts", chunks, top_k=6, min_score=0.0) if topic else chunks[:6]
    sentences: list[tuple[str, dict[str, Any]]] = []
    for c in ranked:
        for s in _sentences(c["text"]):
            sentences.append((s, c))
    if not sentences:
        raise ValidationError("The selected material does not contain enough text to draft content")
    sources = build_citations(ranked, excerpt_words=40)
    payload: dict[str, Any] = {"topic": topic, "kind": kind, "items": [], "warning": "AI-generated draft — trainer review and approval required before publishing."}
    if kind == "summary":
        payload["items"] = [{"text": s} for s, _ in sentences[:6]]
    elif kind == "flashcard":
        for s, _ in sentences[:6]:
            words = s.split()
            if len(words) > 8:
                payload["items"].append({"front": f"What does the material say about '{' '.join(words[2:5])}…'?", "back": s})
    elif kind == "short_answer":
        for s, _ in sentences[:4]:
            payload["items"].append({"question": f"Explain the following idea from the course material: {' '.join(s.split()[:6])}…", "reference_answer": s})
    else:  # mcq
        for s, _ in sentences[:4]:
            words = s.split()
            if len(words) < 9:
                continue
            answer = " ".join(words[3:7])
            stem = s.replace(answer, "______", 1)
            payload["items"].append({
                "question": f"Complete the statement from the course material: {stem[:220]}",
                "options": [answer, "A concept not mentioned in the material", "None of the above", "Cannot be determined from the material"],
                "correct_index": 0,
            })
    draft = AIContentDraft(
        trainer_id=trainer_id, course_id=course_id, document_id=document_id, kind=kind,
        payload=payload, sources=sources, status="draft", is_ai_generated=True,
    )
    db.add(draft)
    db.add(AIOperation(kind="content_draft", actor_id=trainer_id, course_id=course_id,
                       model="local-extractive", status="draft", chunks_retrieved=len(ranked),
                       metadata={"kind": kind, "draft_items": len(payload["items"])}))
    db.flush()
    return draft
