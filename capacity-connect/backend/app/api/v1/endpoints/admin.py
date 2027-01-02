"""Administration: users, competencies, approvals, analytics, audit and AI operations."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.audit import record_audit
from app.core.errors import ConflictError, NotFoundError, ValidationError
from app.core.permissions import CurrentUser, get_current_user, require_admin
from app.core.security import hash_password
from app.db.session import get_db
from app.models.assessment import AssessmentAttempt, AssessmentResult
from app.models.competency import CompetencyFramework, Skill, SkillCategory
from app.models.engagement import Certificate, Notification
from app.models.identity import (
    AuditLog, Cohort, CohortMember, Institution, Role, StudentProfile,
    SystemSetting, TrainerApplication, TrainerProfile, User, UserRole,
)
from app.models.intelligence import AIOperation, EarlyInterventionFlag, RoleReadinessSnapshot, SkillEvidence, UserSkill
from app.models.learning import Course, Enrollment
from app.schemas.learning import SkillIn
from app.services.auth_service import user_out

router = APIRouter(tags=["admin"])


@router.post("/trainer-applications", status_code=201)
def apply_for_trainer(payload: dict, ctx: CurrentUser = Depends(get_current_user), db: Session = Depends(get_db)):
    if not ctx.is_student:
        raise ValidationError("Only students may apply for trainer access")
    if db.execute(select(TrainerApplication).where(TrainerApplication.user_id == ctx.id,
                                                    TrainerApplication.status == "pending")).scalar_one_or_none():
        raise ConflictError("You already have a pending application")
    a = TrainerApplication(user_id=ctx.id, qualifications=payload.get("qualifications", ""),
                           expertise=payload.get("expertise", []), status="pending")
    db.add(a)
    record_audit(db, actor_id=ctx.id, action="trainer_application", resource_type="application", resource_id=a.id)
    db.flush()
    return {"id": a.id, "status": a.status, "message": "Application submitted for administrator review."}


@router.get("/admin/trainer-applications")
def applications(ctx: CurrentUser = Depends(require_admin), db: Session = Depends(get_db)):
    rows = db.execute(select(TrainerApplication).order_by(TrainerApplication.created_at.desc())).scalars().all()
    users = {u.id: u for u in db.execute(select(User)).scalars().all()}
    return {"items": [{"id": a.id, "user_id": a.user_id, "applicant": users[a.user_id].full_name if a.user_id in users else "",
                       "email": users[a.user_id].email if a.user_id in users else "",
                       "qualifications": a.qualifications, "expertise": a.expertise,
                       "status": a.status, "notes": a.notes,
                       "created_at": a.created_at.isoformat() if a.created_at else None} for a in rows]}


@router.post("/admin/trainer-applications/{application_id}/approve")
def approve_application(application_id: str, ctx: CurrentUser = Depends(require_admin), db: Session = Depends(get_db)):
    a = db.get(TrainerApplication, application_id)
    if not a:
        raise NotFoundError("Application not found")
    if a.status != "pending":
        raise ConflictError("Application has already been reviewed")
    role = db.execute(select(Role).where(Role.name == "trainer")).scalar_one()
    if not db.execute(select(UserRole).where(UserRole.user_id == a.user_id,
                                              UserRole.role_id == role.id)).scalar_one_or_none():
        db.add(UserRole(user_id=a.user_id, role_id=role.id))
    p = db.execute(select(TrainerProfile).where(TrainerProfile.user_id == a.user_id)).scalar_one_or_none()
    if not p:
        p = TrainerProfile(user_id=a.user_id)
        db.add(p)
    p.qualifications = a.qualifications
    p.is_approved = True
    p.approved_by = ctx.id
    p.approved_at = datetime.now(timezone.utc)
    a.status, a.reviewed_by, a.reviewed_at = "approved", ctx.id, datetime.now(timezone.utc)
    from app.services.notifications import notify
    notify(db, user_id=a.user_id, type="approval", title="Trainer access approved",
           body="You can now create courses, assessments and evaluate submissions.", link="/app/trainer")
    record_audit(db, actor_id=ctx.id, action="trainer_approved", resource_type="application", resource_id=a.id)
    db.flush()
    return {"id": a.id, "status": a.status, "message": "Trainer approved and role granted."}


@router.post("/admin/trainer-applications/{application_id}/reject")
def reject_application(application_id: str, payload: dict = {}, ctx: CurrentUser = Depends(require_admin),
                        db: Session = Depends(get_db)):
    a = db.get(TrainerApplication, application_id)
    if not a:
        raise NotFoundError("Application not found")
    if a.status != "pending":
        raise ConflictError("Application has already been reviewed")
    a.status, a.reviewed_by, a.reviewed_at = "rejected", ctx.id, datetime.now(timezone.utc)
    a.notes = payload.get("notes", "")
    record_audit(db, actor_id=ctx.id, action="trainer_rejected", resource_type="application", resource_id=a.id)
    db.flush()
    return {"id": a.id, "status": a.status, "message": "Application rejected."}


@router.get("/admin/users")
def list_users(q: str = "", role: str | None = None, limit: int = Query(50, ge=1, le=200),
               offset: int = Query(0, ge=0), ctx: CurrentUser = Depends(require_admin),
               db: Session = Depends(get_db)):
    stmt = select(User)
    if q:
        stmt = stmt.where(User.email.ilike(f"%{q}%") | User.full_name.ilike(f"%{q}%"))
    rows = db.execute(stmt.order_by(User.created_at.desc()).limit(limit).offset(offset)).scalars().all()
    items = [user_out(db, u) for u in rows]
    if role:
        items = [i for i in items if role in i["roles"]]
    return {"items": items, "total": len(items), "limit": limit, "offset": offset}


@router.patch("/admin/users/{user_id}")
def update_user(user_id: str, payload: dict, ctx: CurrentUser = Depends(require_admin), db: Session = Depends(get_db)):
    u = db.get(User, user_id)
    if not u:
        raise NotFoundError("User not found")
    if "status" in payload and payload["status"] in ("active", "suspended"):
        u.status = payload["status"]
    if "roles" in payload:
        valid = {r.name: r.id for r in db.execute(select(Role)).scalars().all()}
        requested = payload["roles"]
        if not isinstance(requested, list) or any(r not in valid for r in requested):
            raise ValidationError("Unknown role in request")
        db.execute(UserRole.__table__.delete().where(UserRole.user_id == user_id))
        for r in requested:
            db.add(UserRole(user_id=user_id, role_id=valid[r]))
    record_audit(db, actor_id=ctx.id, action="user_updated", resource_type="user", resource_id=user_id,
                 details={k: v for k, v in payload.items() if k != "password"})
    db.flush()
    return user_out(db, u)


@router.get("/admin/competencies")
def competencies(ctx: CurrentUser = Depends(require_admin), db: Session = Depends(get_db)):
    skills = db.execute(select(Skill).order_by(Skill.name)).scalars().all()
    cats = {c.id: c.name for c in db.execute(select(SkillCategory)).scalars().all()}
    return {"items": [{"id": s.id, "code": s.code, "name": s.name, "description": s.description,
                       "category": cats.get(s.category_id), "framework_id": s.framework_id} for s in skills],
            "categories": list(cats.values())}


@router.post("/admin/competencies", status_code=201)
def create_competency(payload: SkillIn, ctx: CurrentUser = Depends(require_admin), db: Session = Depends(get_db)):
    if db.execute(select(Skill).where(Skill.code == payload.code)).scalar_one_or_none():
        raise ConflictError("Skill code already exists")
    cat = db.execute(select(SkillCategory).where(SkillCategory.name == payload.category)).scalar_one_or_none()
    if not cat:
        cat = SkillCategory(name=payload.category)
        db.add(cat)
        db.flush()
    s = Skill(code=payload.code, name=payload.name, description=payload.description, category_id=cat.id)
    db.add(s)
    record_audit(db, actor_id=ctx.id, action="competency_created", resource_type="skill", resource_id=s.id)
    db.flush()
    return {"id": s.id, "code": s.code, "name": s.name}


@router.get("/admin/analytics")
def analytics(ctx: CurrentUser = Depends(require_admin), db: Session = Depends(get_db)):
    def count(model, *conds):
        stmt = select(func.count()).select_from(model)
        for c in conds:
            stmt = stmt.where(c)
        return db.scalar(stmt) or 0

    results = db.execute(select(AssessmentResult.percentage)).scalars().all()
    readiness = [r[0] for r in db.execute(select(RoleReadinessSnapshot.readiness_percentage)).all()]
    scores = [r[0] for r in db.execute(select(UserSkill.verified_score)).all()]
    dist = {
        "foundation": sum(1 for x in scores if x < 40),
        "developing": sum(1 for x in scores if 40 <= x < 60),
        "proficient": sum(1 for x in scores if 60 <= x < 80),
        "advanced": sum(1 for x in scores if x >= 80),
    }
    return {
        "total_students": count(UserRole, UserRole.role_id == db.scalar(select(Role.id).where(Role.name == "student"))),
        "total_trainers": count(TrainerProfile, TrainerProfile.is_approved.is_(True)),
        "pending_trainer_applications": count(TrainerApplication, TrainerApplication.status == "pending"),
        "active_courses": count(Course, Course.status == "published"),
        "enrollments": count(Enrollment),
        "completed_enrollments": count(Enrollment, Enrollment.status == "completed"),
        "assessment_attempts": count(AssessmentAttempt),
        "average_assessment_percentage": round(sum(results) / len(results), 1) if results else 0.0,
        "verified_evidence_items": count(SkillEvidence, SkillEvidence.status == "verified"),
        "competency_distribution": dist,
        "role_readiness_distribution": {
            "below_40": sum(1 for x in readiness if x < 40),
            "40_to_70": sum(1 for x in readiness if 40 <= x < 70),
            "70_plus": sum(1 for x in readiness if x >= 70),
            "average": round(sum(readiness) / len(readiness), 1) if readiness else 0.0,
        },
        "cohorts": count(Cohort),
        "certificates": count(Certificate),
        "intervention_flags": count(EarlyInterventionFlag, EarlyInterventionFlag.status == "open"),
        "notifications": count(Notification),
        "source": "Live aggregate queries over persistent database tables",
    }


@router.get("/admin/audit-logs")
def audit_logs(limit: int = Query(100, ge=1, le=500), offset: int = Query(0, ge=0),
                ctx: CurrentUser = Depends(require_admin), db: Session = Depends(get_db)):
    rows = db.execute(select(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit).offset(offset)).scalars().all()
    return {"items": [{"id": a.id, "actor_id": a.actor_id, "action": a.action,
                       "resource_type": a.resource_type, "resource_id": a.resource_id,
                       "details": a.details, "ip": a.ip,
                       "created_at": a.created_at.isoformat() if a.created_at else None} for a in rows]}


@router.get("/admin/ai-operations")
def ai_operations(limit: int = Query(100, ge=1, le=500), ctx: CurrentUser = Depends(require_admin),
                  db: Session = Depends(get_db)):
    rows = db.execute(select(AIOperation).order_by(AIOperation.created_at.desc()).limit(limit)).scalars().all()
    return {"items": [{"id": a.id, "kind": a.kind, "model": a.model, "status": a.status,
                       "chunks_retrieved": a.chunks_retrieved, "latency_ms": a.latency_ms,
                       "details": a.details, "created_at": a.created_at.isoformat() if a.created_at else None}
                      for a in rows]}


@router.get("/admin/settings")
def get_settings(ctx: CurrentUser = Depends(require_admin), db: Session = Depends(get_db)):
    rows = db.execute(select(SystemSetting)).scalars().all()
    return {"items": [{"key": s.key, "value": s.value,
                       "updated_at": s.updated_at.isoformat() if s.updated_at else None} for s in rows]}


@router.put("/admin/settings")
def update_settings(payload: dict, ctx: CurrentUser = Depends(require_admin), db: Session = Depends(get_db)):
    key = payload.get("key")
    value = payload.get("value")
    if not key or not isinstance(value, dict):
        raise ValidationError("Provide 'key' and an object 'value'")
    s = db.execute(select(SystemSetting).where(SystemSetting.key == key)).scalar_one_or_none()
    if not s:
        s = SystemSetting(key=key)
        db.add(s)
    s.value = value
    s.updated_by = ctx.id
    record_audit(db, actor_id=ctx.id, action="setting_updated", resource_type="setting", resource_id=key)
    db.flush()
    return {"key": key, "value": value}


@router.get("/admin/certificates")
def list_certificates(ctx: CurrentUser = Depends(require_admin), db: Session = Depends(get_db)):
    rows = db.execute(select(Certificate).order_by(Certificate.issued_at.desc())).scalars().all()
    users = {u.id: u.full_name for u in db.execute(select(User)).scalars().all()}
    courses = {c.id: c.title for c in db.execute(select(Course)).scalars().all()}
    return {"items": [{"id": c.id, "code": c.code, "student_id": c.student_id,
                       "student_name": users.get(c.student_id), "course_title": courses.get(c.course_id),
                       "title": c.title, "status": c.status,
                       "issued_at": c.issued_at.isoformat() if c.issued_at else None} for c in rows]}


@router.post("/admin/certificates/issue", status_code=201)
def issue_certificate(payload: dict, ctx: CurrentUser = Depends(require_admin), db: Session = Depends(get_db)):
    student_id, course_id = payload.get("student_id"), payload.get("course_id")
    if not db.get(User, student_id) or not db.get(Course, course_id):
        raise ValidationError("Unknown student or course")
    from app.core.security import secure_random_slug
    code = "CC-" + secure_random_slug(9).replace("-", "").replace("_", "")[:12].upper()
    c = Certificate(student_id=student_id, course_id=course_id, code=code,
                     title=payload.get("title", "Course completion certificate"),
                     issued_by=ctx.id, details={"issued_by": "admin"})
    db.add(c)
    from app.services.notifications import notify
    notify(db, user_id=student_id, type="certificate", title="Certificate issued",
           body=f"Verification code {code}", link="/app/certificates")
    record_audit(db, actor_id=ctx.id, action="certificate_issued", resource_type="certificate",
                 resource_id=c.id)
    db.flush()
    return {"id": c.id, "code": code, "message": "Certificate issued with a verifiable code."}


@router.post("/public/contact", status_code=201)
def contact_message(payload: dict, db: Session = Depends(get_db)):
    """Public contact form: stored as a system setting for administrator review."""
    name = str(payload.get("name", ""))[:200]
    email = str(payload.get("email", ""))[:200]
    message = str(payload.get("message", ""))[:4000]
    if not name or not email or not message:
        raise ValidationError("Name, email and message are required")
    if "@" not in email:
        raise ValidationError("Enter a valid email address")
    import uuid
    key = f"contact:{uuid.uuid4()}"
    db.add(SystemSetting(key=key, value={"name": name, "email": email, "message": message, "status": "new"}))
    db.flush()
    return {"message": "Message recorded. The team will review it.", "id": key}
