"""Course serialization and progress helpers."""
from __future__ import annotations

from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.competency import CourseSkillMapping, Skill
from app.models.learning import Course, CourseModule, Enrollment, Lesson, LearningResource


def course_out(db: Session, c: Course) -> dict[str, Any]:
    modules = db.scalar(select(func.count()).select_from(CourseModule).where(CourseModule.course_id == c.id)) or 0
    enrolled = db.scalar(select(func.count()).select_from(Enrollment).where(Enrollment.course_id == c.id)) or 0
    trainer = None
    if c.trainer_id:
        from app.models.identity import User
        u = db.get(User, c.trainer_id)
        trainer = u.full_name if u else None
    return {
        "id": c.id, "code": c.code, "title": c.title, "description": c.description,
        "level": c.level, "status": c.status, "estimated_hours": c.estimated_hours,
        "trainer_id": c.trainer_id, "trainer_name": trainer, "is_demo": c.is_demo,
        "module_count": modules, "enrollment_count": enrolled,
        "created_at": c.created_at.isoformat() if c.created_at else None,
    }


def course_detail(db: Session, c: Course) -> dict[str, Any]:
    out = course_out(db, c)
    mods = db.execute(
        select(CourseModule).where(CourseModule.course_id == c.id).order_by(CourseModule.order_index)
    ).scalars().all()
    modules = []
    for m in mods:
        lessons = db.execute(
            select(Lesson).where(Lesson.module_id == m.id).order_by(Lesson.order_index)
        ).scalars().all()
        modules.append({
            "id": m.id, "title": m.title, "description": m.description,
            "order_index": m.order_index, "estimated_minutes": m.estimated_minutes,
            "lessons": [
                {"id": l.id, "title": l.title, "summary": l.summary, "content": l.content,
                 "objectives": l.objectives, "duration_minutes": l.duration_minutes,
                 "order_index": l.order_index}
                for l in lessons
            ],
        })
    out["modules"] = modules
    resources = db.execute(
        select(LearningResource).where(LearningResource.course_id == c.id)
    ).scalars().all()
    out["resources"] = [
        {"id": r.id, "title": r.title, "type": r.type, "mime_type": r.mime_type,
         "size_bytes": r.size_bytes, "lesson_id": r.lesson_id, "is_downloadable": r.is_downloadable}
        for r in resources
    ]
    mappings = db.execute(
        select(CourseSkillMapping, Skill)
        .join(Skill, Skill.id == CourseSkillMapping.skill_id)
        .where(CourseSkillMapping.course_id == c.id)
    ).all()
    out["skill_mappings"] = [
        {"skill_id": m.skill_id, "skill_name": s.name, "projected_gain": m.projected_gain,
         "confidence": m.confidence, "rationale": m.rationale}
        for m, s in mappings
    ]
    return out


def recalc_progress(db: Session, enrollment: Enrollment) -> float:
    from app.models.learning import LessonProgress
    total = db.scalar(
        select(func.count()).select_from(Lesson)
        .join(CourseModule, CourseModule.id == Lesson.module_id)
        .where(CourseModule.course_id == enrollment.course_id)
    ) or 0
    done = db.scalar(
        select(func.count()).select_from(LessonProgress)
        .where(LessonProgress.enrollment_id == enrollment.id, LessonProgress.completed.is_(True))
    ) or 0
    pct = round(100.0 * done / total, 1) if total else 0.0
    enrollment.progress_pct = min(100.0, pct)
    if enrollment.progress_pct >= 100.0 and enrollment.completed_at is None:
        from datetime import datetime, timezone
        enrollment.completed_at = datetime.now(timezone.utc)
        enrollment.status = "completed"
    db.flush()
    return enrollment.progress_pct
