"""Gamification, notifications and low-bandwidth offline study packs."""
from __future__ import annotations

import hashlib
import json
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.audit import record_audit
from app.core.errors import ForbiddenError, NotFoundError, ValidationError
from app.core.permissions import CurrentUser, require_any, require_student
from app.db.session import get_db
from app.engines.gamification import BADGE_RULES
from app.models.assessment import Assessment, Question, QuestionOption
from app.models.engagement import (
    Badge, LearningStreak, Notification, OfflinePackMetadata, UserBadge,
)
from app.models.intelligence import AIContentDraft, SkillEvidence
from app.models.learning import Course, CourseModule, Enrollment, LearningResource, Lesson, LessonProgress

router = APIRouter(tags=["engagement"])


@router.get("/gamification/me")
def gamification(ctx: CurrentUser = Depends(require_any), db: Session = Depends(get_db)):
    badges = db.execute(select(UserBadge).where(UserBadge.user_id == ctx.id)
                        .order_by(UserBadge.awarded_at.desc())).scalars().all()
    names = {b.id: b for b in db.execute(select(Badge)).scalars().all()}
    streak = db.execute(select(LearningStreak).where(LearningStreak.user_id == ctx.id)).scalar_one_or_none()
    evidence = db.execute(select(SkillEvidence).where(SkillEvidence.student_id == ctx.id,
                                                      SkillEvidence.status == "verified")).scalars().all()
    return {
        "badges": [{"code": names[b.badge_id].code if b.badge_id in names else "",
                    "name": names[b.badge_id].name if b.badge_id in names else "",
                    "description": names[b.badge_id].description if b.badge_id in names else "",
                    "awarded_at": b.awarded_at.isoformat() if b.awarded_at else None} for b in badges],
        "streak": {"current": streak.current_streak if streak else 0,
                   "longest": streak.longest_streak if streak else 0,
                   "qualified_days": streak.qualified_days if streak else []},
        "verified_evidence_count": len(evidence),
        "milestones": [
            {"name": "First verified evidence", "reached": len(evidence) >= 1, "target": 1},
            {"name": "Five verified evidence items", "reached": len(evidence) >= 5, "target": 5},
            {"name": "Three distinct verified skills",
             "reached": len({e.skill_id for e in evidence}) >= 3,
             "target": 3},
        ],
        "policy": "Badges are awarded only from verified evidence; passive lesson views and repeated trivial quizzes cannot farm awards.",
    }


@router.get("/gamification/me/badges")
def my_badges(ctx: CurrentUser = Depends(require_any), db: Session = Depends(get_db)):
    rows = db.execute(select(UserBadge).where(UserBadge.user_id == ctx.id)).scalars().all()
    names = {b.id: b for b in db.execute(select(Badge)).scalars().all()}
    return {"items": [{"code": names[r.badge_id].code if r.badge_id in names else "",
                       "name": names[r.badge_id].name if r.badge_id in names else "",
                       "awarded_at": r.awarded_at.isoformat() if r.awarded_at else None} for r in rows],
            "available": BADGE_RULES}


@router.get("/notifications/me")
def my_notifications(unread_only: bool = False, ctx: CurrentUser = Depends(require_any),
                     db: Session = Depends(get_db)):
    stmt = select(Notification).where(Notification.user_id == ctx.id)
    if unread_only:
        stmt = stmt.where(Notification.is_read.is_(False))
    rows = db.execute(stmt.order_by(Notification.created_at.desc()).limit(100)).scalars().all()
    return {"items": [{"id": n.id, "type": n.type, "title": n.title, "body": n.body,
                       "link": n.link, "is_read": n.is_read,
                       "created_at": n.created_at.isoformat() if n.created_at else None} for n in rows],
            "unread_count": sum(1 for n in rows if not n.is_read)}


@router.post("/notifications/{notification_id}/read")
def mark_read(notification_id: str, ctx: CurrentUser = Depends(require_any), db: Session = Depends(get_db)):
    n = db.get(Notification, notification_id)
    if not n or n.user_id != ctx.id:
        raise NotFoundError("Notification not found")
    n.is_read = True
    db.flush()
    return {"id": n.id, "is_read": True}


@router.post("/notifications/read-all")
def mark_all_read(ctx: CurrentUser = Depends(require_any), db: Session = Depends(get_db)):
    rows = db.execute(select(Notification).where(Notification.user_id == ctx.id,
                                                Notification.is_read.is_(False))).scalars().all()
    for n in rows:
        n.is_read = True
    db.flush()
    return {"updated": len(rows)}


def _pack_payload(db: Session, course: Course, student_id: str) -> dict[str, Any]:
    lessons = db.execute(
        select(Lesson).join(CourseModule, CourseModule.id == Lesson.module_id)
        .where(CourseModule.course_id == course.id).order_by(Lesson.order_index)
    ).scalars().all()
    from app.models.intelligence import Document
    docs = db.execute(select(Document).where(Document.course_id == course.id,
                                              Document.status == "indexed")).scalars().all()
    flashcards = []
    for d in db.execute(select(AIContentDraft).where(
            AIContentDraft.course_id == course.id, AIContentDraft.kind == "flashcard",
            AIContentDraft.status == "approved")).scalars().all():
        flashcards.extend(d.payload.get("items", []))
    questions = []
    for q in db.execute(
        select(Question).join(Assessment, Assessment.id == Question.assessment_id)
        .where(Assessment.course_id == course.id, Assessment.is_published.is_(True))
        .limit(20)
    ).scalars().all():
        opts = db.execute(select(QuestionOption).where(QuestionOption.question_id == q.id)).scalars().all()
        questions.append({"id": q.id, "prompt": q.prompt, "type": q.type, "difficulty": q.difficulty,
                           "options": [{"id": o.id, "label": o.label} for o in opts]})
    resources = db.execute(select(LearningResource).where(
        LearningResource.course_id == course.id, LearningResource.is_downloadable.is_(True))).scalars().all()
    return {
        "course": {"id": course.id, "title": course.title, "code": course.code},
        "lesson_summaries": [{"id": l.id, "title": l.title, "summary": l.summary,
                               "objectives": l.objectives} for l in lessons],
        "authorized_materials": [{"id": d.id, "title": d.title, "filename": d.filename,
                                   "page_count": d.page_count,
                                   "download_url": f"/api/v1/documents/{d.id}/download"} for d in docs],
        "notes": [{"id": r.id, "title": r.title, "content": r.content} for r in resources],
        "flashcards": flashcards,
        "practice_questions": questions,
        "learning_objectives": sorted({o for l in lessons for o in (l.objectives or [])}),
        "policy": "Offline study pack. No answer keys are included and offline work is NEVER marked as verified "
                  "until synchronised and validated by the server.",
    }


@router.get("/offline-packs")
def list_packs(ctx: CurrentUser = Depends(require_student), db: Session = Depends(get_db)):
    enrolled = db.execute(select(Enrollment).where(Enrollment.student_id == ctx.id)).scalars().all()
    courses = {c.id: c for c in db.execute(select(Course)).scalars().all()}
    rows = db.execute(select(OfflinePackMetadata).where(OfflinePackMetadata.student_id == ctx.id)
                      .order_by(OfflinePackMetadata.generated_at.desc())).scalars().all()
    latest = {}
    for r in rows:
        if r.course_id not in latest or r.version > latest[r.course_id].version:
            latest[r.course_id] = r
    return {"items": [
        {"id": r.id, "course_id": r.course_id, "course_title": courses[r.course_id].title if r.course_id in courses else "",
         "version": r.version, "title": r.title, "size_bytes": r.size_bytes,
         "checksum": r.checksum, "status": r.status,
         "last_synced_at": r.last_synced_at.isoformat() if r.last_synced_at else None,
         "generated_at": r.generated_at.isoformat() if r.generated_at else None,
         "is_latest": latest.get(r.course_id) and latest[r.course_id].id == r.id}
        for r in rows
    ], "enrolled_courses": [{"id": e.course_id, "title": courses[e.course_id].title if e.course_id in courses else "",
                              "latest_version": latest[e.course_id].version if e.course_id in latest else 0}
                             for e in enrolled]}


@router.post("/offline-packs", status_code=201)
def create_pack(payload: dict, ctx: CurrentUser = Depends(require_student), db: Session = Depends(get_db)):
    course_id = payload.get("course_id")
    c = db.get(Course, course_id) if course_id else None
    if not c:
        raise NotFoundError("Course not found")
    if not db.execute(select(Enrollment).where(Enrollment.course_id == course_id,
                                               Enrollment.student_id == ctx.id)).scalar_one_or_none():
        raise ForbiddenError("Enrol in the course before downloading its study pack")
    body = _pack_payload(db, c, ctx.id)
    raw = json.dumps(body, ensure_ascii=False, sort_keys=True).encode("utf-8")
    version = (db.scalar(select(OfflinePackMetadata.version).where(
        OfflinePackMetadata.student_id == ctx.id, OfflinePackMetadata.course_id == course_id)
        .order_by(OfflinePackMetadata.version.desc())) or 0) + 1
    p = OfflinePackMetadata(course_id=course_id, student_id=ctx.id, version=version,
                            title=f"{c.title} — offline study pack v{version}",
                            size_bytes=len(raw), checksum=hashlib.sha256(raw).hexdigest(),
                            items={"lessons": len(body["lesson_summaries"]),
                                   "materials": len(body["authorized_materials"]),
                                   "flashcards": len(body["flashcards"]),
                                   "practice_questions": len(body["practice_questions"])},
                            payload=body, status="ready")
    db.add(p)
    # Storage management: keep the three most recent packs per course.
    old = db.execute(select(OfflinePackMetadata).where(
        OfflinePackMetadata.student_id == ctx.id, OfflinePackMetadata.course_id == course_id)
        .order_by(OfflinePackMetadata.version.desc()).offset(3)).scalars().all()
    for o in old:
        db.delete(o)
    record_audit(db, actor_id=ctx.id, action="offline_pack_created", resource_type="offline_pack",
                 resource_id=p.id, details={"course_id": course_id, "version": version})
    db.flush()
    return {"id": p.id, "course_id": course_id, "version": version, "size_bytes": p.size_bytes,
            "checksum": p.checksum, "status": p.status, "download_url": f"/api/v1/offline-packs/{p.id}/download",
            "sync_status": "not_synced", "items": p.items,
            "message": "Pack ready for offline caching. No verified credit is granted for offline work."}


@router.get("/offline-packs/{pack_id}/download")
def download_pack(pack_id: str, ctx: CurrentUser = Depends(require_student), db: Session = Depends(get_db)):
    p = db.get(OfflinePackMetadata, pack_id)
    if not p or p.student_id != ctx.id:
        raise NotFoundError("Offline pack not found")
    raw = json.dumps(p.payload, ensure_ascii=False).encode("utf-8")
    return Response(content=raw, media_type="application/json",
                     headers={"Content-Disposition": f'attachment; filename="study-pack-v{p.version}.json"',
                              "X-Pack-Version": str(p.version), "X-Sync-Status": p.status})


@router.post("/offline-packs/{pack_id}/sync")
def sync_pack(pack_id: str, payload: dict = {}, ctx: CurrentUser = Depends(require_student),
              db: Session = Depends(get_db)):
    p = db.get(OfflinePackMetadata, pack_id)
    if not p or p.student_id != ctx.id:
        raise NotFoundError("Offline pack not found")
    e = db.execute(select(Enrollment).where(Enrollment.course_id == p.course_id,
                                             Enrollment.student_id == ctx.id)).scalar_one_or_none()
    if not e:
        raise ForbiddenError("Enrolment required to synchronise progress")
    completed = payload.get("completed_lesson_ids", [])
    valid = {l.id for l in db.execute(
        select(Lesson).join(CourseModule, CourseModule.id == Lesson.module_id)
        .where(CourseModule.course_id == p.course_id)).scalars().all()}
    accepted = [lid for lid in completed if lid in valid][:100]
    for lid in accepted:
        row = db.execute(select(LessonProgress).where(LessonProgress.enrollment_id == e.id,
                                                       LessonProgress.lesson_id == lid)).scalar_one_or_none()
        if not row:
            row = LessonProgress(enrollment_id=e.id, lesson_id=lid)
            db.add(row)
        row.completed = True
        row.completed_at = datetime.now(timezone.utc)
    from app.services.course_service import recalc_progress
    progress = recalc_progress(db, e)
    p.status = "synced"
    p.last_synced_at = datetime.now(timezone.utc)
    record_audit(db, actor_id=ctx.id, action="offline_pack_synced", resource_type="offline_pack",
                 resource_id=p.id, details={"lessons": len(accepted), "verified_evidence_created": 0})
    db.flush()
    return {"pack_id": p.id, "status": p.status, "lessons_accepted": len(accepted),
            "course_progress_pct": progress, "verified_evidence_created": 0,
            "message": "Lesson progress synchronised and validated. No skill evidence or verified score was created "
                       "from offline work; verified competency requires a server-validated assessment or rubric evaluation."}
