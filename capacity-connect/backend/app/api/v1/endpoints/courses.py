"""Course catalogue, modules, lessons, resources, enrolment and progress."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.audit import record_audit
from app.core.errors import ConflictError, ForbiddenError, NotFoundError, ValidationError
from app.core.permissions import (
    CurrentUser, require_admin, require_any, require_course_access, require_course_owner,
    require_student, require_trainer, get_current_user,
)
from app.core.security import secure_random_slug
from app.db.session import get_db
from app.models.competency import CourseSkillMapping, Skill
from app.models.engagement import Certificate, Notification
from app.models.learning import (
    Course, CourseModule, Enrollment, LearningResource, Lesson, LessonProgress,
)
from app.schemas.learning import CourseIn, CourseSkillMappingIn, LessonIn, ModuleIn
from app.services.course_service import course_detail, course_out, recalc_progress
from app.services.notifications import notify

router = APIRouter(tags=["courses"])


@router.get("/courses")
def list_courses(
    q: str = "", level: str | None = None, skill_id: str | None = None,
    limit: int = Query(50, ge=1, le=200), offset: int = Query(0, ge=0),
    ctx: CurrentUser = Depends(get_current_user), db: Session = Depends(get_db),
):
    stmt = select(Course).where(Course.status == "published")
    if q:
        stmt = stmt.where(or_(Course.title.ilike(f"%{q}%"), Course.description.ilike(f"%{q}%"), Course.code.ilike(f"%{q}%")))
    if level:
        stmt = stmt.where(Course.level == level)
    if skill_id:
        stmt = stmt.join(CourseSkillMapping, CourseSkillMapping.course_id == Course.id).where(
            CourseSkillMapping.skill_id == skill_id)
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    courses = db.execute(stmt.order_by(Course.title).limit(limit).offset(offset)).scalars().all()
    items = []
    for c in courses:
        out = course_out(db, c)
        e = db.execute(select(Enrollment).where(Enrollment.course_id == c.id,
                                                 Enrollment.student_id == ctx.id)).scalar_one_or_none()
        out["enrolled"] = bool(e)
        out["progress_pct"] = e.progress_pct if e else 0.0
        items.append(out)
    return {"items": items, "total": total, "limit": limit, "offset": offset}


@router.get("/courses/{course_id}")
def get_course(course_id: str, ctx: CurrentUser = Depends(get_current_user), db: Session = Depends(get_db)):
    c = db.get(Course, course_id)
    if not c:
        raise NotFoundError("Course not found")
    out = course_detail(db, c)
    enrolled = db.execute(
        select(Enrollment).where(Enrollment.course_id == course_id, Enrollment.student_id == ctx.id)
    ).scalar_one_or_none()
    out["enrolled"] = bool(enrolled)
    out["progress_pct"] = enrolled.progress_pct if enrolled else 0.0
    if not (ctx.is_admin or ctx.is_trainer and c.trainer_id == ctx.id or enrolled):
        # Catalogue preview: hide full lesson bodies until enrolment.
        for m in out["modules"]:
            for l in m["lessons"]:
                l["content"] = ""
        out["access_note"] = "Enrol to view full lesson content and authorised materials."
    return out


@router.post("/courses", status_code=201)
def create_course(payload: CourseIn, ctx: CurrentUser = Depends(require_trainer), db: Session = Depends(get_db)):
    if db.execute(select(Course).where(Course.code == payload.code)).scalar_one_or_none():
        raise ConflictError("Course code already exists")
    c = Course(**payload.model_dump(), trainer_id=ctx.id, published_at=datetime.now(timezone.utc))
    db.add(c)
    record_audit(db, actor_id=ctx.id, action="course_created", resource_type="course", resource_id=c.id)
    db.flush()
    return course_out(db, c)


@router.put("/courses/{course_id}")
def update_course(course_id: str, payload: CourseIn, ctx: CurrentUser = Depends(require_trainer), db: Session = Depends(get_db)):
    c = require_course_owner(db, ctx, course_id)
    for k, v in payload.model_dump().items():
        setattr(c, k, v)
    record_audit(db, actor_id=ctx.id, action="course_updated", resource_type="course", resource_id=c.id)
    db.flush()
    return course_out(db, c)


@router.post("/courses/{course_id}/modules", status_code=201)
def add_module(course_id: str, payload: ModuleIn, ctx: CurrentUser = Depends(require_trainer), db: Session = Depends(get_db)):
    require_course_owner(db, ctx, course_id)
    m = CourseModule(course_id=course_id, **payload.model_dump())
    db.add(m)
    db.flush()
    return {"id": m.id, "course_id": course_id, **payload.model_dump()}


@router.post("/courses/{course_id}/lessons", status_code=201)
def add_lesson(course_id: str, payload: LessonIn, ctx: CurrentUser = Depends(require_trainer), db: Session = Depends(get_db)):
    require_course_owner(db, ctx, course_id)
    m = db.get(CourseModule, payload.module_id)
    if not m or m.course_id != course_id:
        raise ValidationError("Module does not belong to this course")
    l = Lesson(**payload.model_dump())
    db.add(l)
    db.flush()
    return {"id": l.id, **payload.model_dump()}


@router.post("/courses/{course_id}/resources", status_code=201)
def add_resource(course_id: str, payload: dict, ctx: CurrentUser = Depends(require_trainer), db: Session = Depends(get_db)):
    require_course_owner(db, ctx, course_id)
    r = LearningResource(course_id=course_id, title=payload.get("title", "Resource"),
                          type=payload.get("type", "note"), content=payload.get("content", ""),
                          lesson_id=payload.get("lesson_id"), is_downloadable=True, uploaded_by=ctx.id)
    db.add(r)
    db.flush()
    return {"id": r.id, "title": r.title, "type": r.type}


@router.get("/resources/{resource_id}/download")
def download_resource(resource_id: str, ctx: CurrentUser = Depends(get_current_user), db: Session = Depends(get_db)):
    r = db.get(LearningResource, resource_id)
    if not r:
        raise NotFoundError("Resource not found")
    require_course_access(db, ctx, r.course_id)
    return Response(content=r.content or "", media_type="text/plain",
                     headers={"Content-Disposition": f'attachment; filename="{r.title[:60]}.txt"'})


@router.post("/courses/{course_id}/enroll", status_code=201)
def enroll(course_id: str, ctx: CurrentUser = Depends(require_student), db: Session = Depends(get_db)):
    c = db.get(Course, course_id)
    if not c or c.status != "published":
        raise NotFoundError("Published course not found")
    existing = db.execute(select(Enrollment).where(Enrollment.course_id == course_id,
                                                   Enrollment.student_id == ctx.id)).scalar_one_or_none()
    if existing:
        return {"id": existing.id, "course_id": course_id, "status": existing.status,
                "progress_pct": existing.progress_pct, "message": "Already enrolled"}
    e = Enrollment(student_id=ctx.id, course_id=course_id)
    db.add(e)
    notify(db, user_id=ctx.id, type="enrollment", title=f"Enrolled in {c.title}",
           body="Your learning dashboard now tracks progress for this course.", link="/app/courses")
    record_audit(db, actor_id=ctx.id, action="course_enrolled", resource_type="course", resource_id=course_id)
    db.flush()
    return {"id": e.id, "course_id": course_id, "status": e.status, "progress_pct": 0.0,
            "message": "Enrolled successfully"}


@router.get("/enrollments/me")
def my_enrollments(ctx: CurrentUser = Depends(require_student), db: Session = Depends(get_db)):
    rows = db.execute(
        select(Enrollment, Course).join(Course, Course.id == Enrollment.course_id)
        .where(Enrollment.student_id == ctx.id).order_by(Enrollment.enrolled_at.desc())
    ).all()
    return {"items": [
        {"id": e.id, "course_id": c.id, "course_title": c.title, "course_code": c.code,
         "status": e.status, "progress_pct": e.progress_pct,
         "enrolled_at": e.enrolled_at.isoformat() if e.enrolled_at else None,
         "completed_at": e.completed_at.isoformat() if e.completed_at else None}
        for e, c in rows
    ]}


@router.get("/courses/{course_id}/progress")
def course_progress(course_id: str, ctx: CurrentUser = Depends(require_student), db: Session = Depends(get_db)):
    e = db.execute(select(Enrollment).where(Enrollment.course_id == course_id,
                                            Enrollment.student_id == ctx.id)).scalar_one_or_none()
    if not e:
        raise ForbiddenError("You are not enrolled in this course")
    done = {p.lesson_id: p for p in db.execute(
        select(LessonProgress).where(LessonProgress.enrollment_id == e.id)
    ).scalars().all()}
    return {"course_id": course_id, "progress_pct": e.progress_pct,
            "completed_lessons": [k for k, v in done.items() if v.completed],
            "status": e.status}


@router.post("/lessons/{lesson_id}/complete")
def complete_lesson(lesson_id: str, ctx: CurrentUser = Depends(require_student), db: Session = Depends(get_db)):
    l = db.get(Lesson, lesson_id)
    if not l:
        raise NotFoundError("Lesson not found")
    m = db.get(CourseModule, l.module_id)
    e = db.execute(select(Enrollment).where(Enrollment.course_id == m.course_id,
                                            Enrollment.student_id == ctx.id)).scalar_one_or_none()
    if not e:
        raise ForbiddenError("Enrol in the course before completing lessons")
    p = db.execute(select(LessonProgress).where(LessonProgress.enrollment_id == e.id,
                                                LessonProgress.lesson_id == l.id)).scalar_one_or_none()
    if not p:
        p = LessonProgress(enrollment_id=e.id, lesson_id=l.id)
        db.add(p)
    p.completed = True
    p.completed_at = datetime.now(timezone.utc)
    db.flush()
    pct = recalc_progress(db, e)
    if e.status == "completed" and not db.execute(
        select(Certificate).where(Certificate.student_id == ctx.id, Certificate.course_id == m.course_id)
    ).scalar_one_or_none():
        c = db.get(Course, m.course_id)
        db.add(Certificate(student_id=ctx.id, course_id=c.id,
                            code=f"CC-{secure_random_slug(9).replace('-', '').replace('_', '')[:12].upper()}",
                            title=f"{c.title} — completion", issued_at=datetime.now(timezone.utc),
                            details={"issued_for": "course_completion"}))
        notify(db, user_id=ctx.id, type="certificate", title="Certificate issued",
               body=f"You completed {c.title}. Your certificate is now verifiable.", link="/app/certificates")
    db.flush()
    return {"lesson_id": lesson_id, "progress_pct": pct, "status": e.status,
            "note": "Lesson completion tracks course progress only; it never creates verified skill evidence."}


@router.get("/courses/{course_id}/skill-map")
def get_skill_map(course_id: str, ctx: CurrentUser = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.execute(
        select(CourseSkillMapping, Skill).join(Skill, Skill.id == CourseSkillMapping.skill_id)
        .where(CourseSkillMapping.course_id == course_id)
    ).all()
    return {"items": [
        {"skill_id": m.skill_id, "skill_name": s.name, "projected_gain": m.projected_gain,
         "confidence": m.confidence, "rationale": m.rationale}
        for m, s in rows
    ]}


@router.put("/courses/{course_id}/skill-map")
def set_skill_map(course_id: str, payload: list[CourseSkillMappingIn],
                  ctx: CurrentUser = Depends(require_trainer), db: Session = Depends(get_db)):
    require_course_owner(db, ctx, course_id)
    db.execute(CourseSkillMapping.__table__.delete().where(CourseSkillMapping.course_id == course_id))
    for p in payload:
        if not db.get(Skill, p.skill_id):
            raise ValidationError(f"Unknown skill {p.skill_id}")
        db.add(CourseSkillMapping(course_id=course_id, **p.model_dump()))
    record_audit(db, actor_id=ctx.id, action="course_skill_map_updated", resource_type="course", resource_id=course_id)
    db.flush()
    return get_skill_map(course_id, ctx, db)
