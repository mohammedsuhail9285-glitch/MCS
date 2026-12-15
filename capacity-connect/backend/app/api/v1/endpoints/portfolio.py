"""Public verified portfolio, certificates and PDF Skill Passport."""
from __future__ import annotations

import hashlib
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.audit import record_audit
from app.core.config import settings
from app.core.errors import ForbiddenError, NotFoundError, ValidationError
from app.core.permissions import CurrentUser, get_current_user, require_any, require_student
from app.core.security import secure_random_slug
from app.db.session import get_db
from app.engines.readiness import calculate_readiness
from app.models.assessment import PracticalSubmission
from app.models.competency import Skill
from app.models.engagement import Certificate, PortfolioItem, PublicPortfolio
from app.models.identity import StudentProfile, SystemSetting
from app.models.intelligence import SkillEvidence, SkillFreshness, UserSkill
from app.models.learning import Course
from app.schemas.intelligence import PortfolioItemIn, PortfolioPublishIn
from app.services.evidence_service import requirements_for_role, target_role_id, user_skills_map
from app.utils.pdf import build_certificate_pdf, build_skill_passport

router = APIRouter(tags=["portfolio"])


def _portfolio_view(db: Session, p: PublicPortfolio) -> dict[str, Any]:
    items = db.execute(select(PortfolioItem).where(PortfolioItem.portfolio_id == p.id)).scalars().all()
    return {"id": p.id, "slug": p.slug, "display_name": p.display_name, "is_active": p.is_active,
            "consent_at": p.consent_at.isoformat() if p.consent_at else None,
            "revoked_at": p.revoked_at.isoformat() if p.revoked_at else None,
            "settings": p.settings,
            "public_url": f"/portfolio/{p.slug}" if p.is_active else None,
            "items": [{"id": i.id, "item_type": i.item_type, "ref_id": i.ref_id,
                       "title": i.title, "summary": i.summary, "is_approved": i.is_approved}
                      for i in items]}


@router.get("/portfolios/me")
def my_portfolio(ctx: CurrentUser = Depends(require_student), db: Session = Depends(get_db)):
    p = db.execute(select(PublicPortfolio).where(PublicPortfolio.student_id == ctx.id)).scalar_one_or_none()
    if not p:
        return {"published": False, "message": "No portfolio published. Explicit consent is required."}
    return {"published": p.is_active, **_portfolio_view(db, p)}


@router.post("/portfolios/me/publish", status_code=201)
def publish(payload: PortfolioPublishIn, ctx: CurrentUser = Depends(require_student), db: Session = Depends(get_db)):
    if not payload.consent:
        raise ValidationError("Explicit student consent is required to publish a public portfolio")
    p = db.execute(select(PublicPortfolio).where(PublicPortfolio.student_id == ctx.id)).scalar_one_or_none()
    if not p:
        p = PublicPortfolio(student_id=ctx.id, slug=secure_random_slug(32))
        db.add(p)
    if p.revoked_at or not p.is_active:
        p.slug = secure_random_slug(32)  # rotation on re-publish
    p.display_name = payload.display_name
    p.is_active = True
    p.consent_at = datetime.now(timezone.utc)
    p.revoked_at = None
    p.settings = {"include_skills": payload.include_skills, "include_projects": payload.include_projects,
                   "include_certificates": payload.include_certificates,
                   "include_readiness": payload.include_readiness}
    db.flush()
    # Replace with ONLY student-approved items derived from verified records.
    db.execute(PortfolioItem.__table__.delete().where(PortfolioItem.portfolio_id == p.id))
    names = {s.id: s.name for s in db.execute(select(Skill)).scalars().all()}
    if payload.include_skills:
        for u in db.execute(select(UserSkill).where(UserSkill.student_id == ctx.id,
                                                      UserSkill.evidence_count > 0)).scalars().all():
            db.add(PortfolioItem(portfolio_id=p.id, item_type="skill", ref_id=u.skill_id,
                                  title=names.get(u.skill_id, u.skill_id),
                                  summary=f"Verified score {u.verified_score:g} · {u.level} · {u.evidence_count} evidence item(s)",
                                  is_approved=True))
    if payload.include_projects:
        for s in db.execute(select(PracticalSubmission).where(
                PracticalSubmission.student_id == ctx.id,
                PracticalSubmission.status == "evaluated").order_by(PracticalSubmission.final_score.desc()).limit(5)).scalars().all():
            db.add(PortfolioItem(portfolio_id=p.id, item_type="project", ref_id=s.id,
                                  title=s.title,
                                  summary=f"Evaluated practical work · score {s.final_score:g}/100",
                                  is_approved=True))
    if payload.include_certificates:
        for c in db.execute(select(Certificate).where(Certificate.student_id == ctx.id,
                                                      Certificate.status == "active")).scalars().all():
            db.add(PortfolioItem(portfolio_id=p.id, item_type="certificate", ref_id=c.id,
                                  title=c.title, summary=f"Verification code {c.code}", is_approved=True))
    record_audit(db, actor_id=ctx.id, action="portfolio_published", resource_type="portfolio", resource_id=p.id)
    db.flush()
    return {**_portfolio_view(db, p), "message": "Published with explicit consent. Only approved items are public."}


@router.patch("/portfolios/me/items")
def update_items(payload: list[PortfolioItemIn], ctx: CurrentUser = Depends(require_student),
                  db: Session = Depends(get_db)):
    p = db.execute(select(PublicPortfolio).where(PublicPortfolio.student_id == ctx.id,
                                                  PublicPortfolio.is_active.is_(True))).scalar_one_or_none()
    if not p:
        raise NotFoundError("No active portfolio")
    allowed = {"skill", "project", "certificate", "evidence"}
    for item in payload:
        if item.item_type not in allowed:
            raise ValidationError(f"Unsupported item type {item.item_type}")
        if item.item_type == "evidence" and item.ref_id:
            ev = db.get(SkillEvidence, item.ref_id)
            if not ev or ev.student_id != ctx.id:
                raise ForbiddenError("Evidence item does not belong to you")
    db.execute(PortfolioItem.__table__.delete().where(PortfolioItem.portfolio_id == p.id))
    for item in payload:
        db.add(PortfolioItem(portfolio_id=p.id, **item.model_dump()))
    record_audit(db, actor_id=ctx.id, action="portfolio_items_updated", resource_type="portfolio", resource_id=p.id)
    db.flush()
    return _portfolio_view(db, p)


@router.post("/portfolios/me/revoke")
def revoke(ctx: CurrentUser = Depends(require_student), db: Session = Depends(get_db)):
    p = db.execute(select(PublicPortfolio).where(PublicPortfolio.student_id == ctx.id)).scalar_one_or_none()
    if not p or not p.is_active:
        raise NotFoundError("No active portfolio")
    p.is_active = False
    p.revoked_at = datetime.now(timezone.utc)
    record_audit(db, actor_id=ctx.id, action="portfolio_revoked", resource_type="portfolio", resource_id=p.id)
    db.flush()
    return {"message": "Sharing revoked. The public URL now returns 404."}


@router.get("/public/portfolios/{slug}")
def public_portfolio(slug: str, db: Session = Depends(get_db)):
    p = db.execute(select(PublicPortfolio).where(PublicPortfolio.slug == slug,
                                                  PublicPortfolio.is_active.is_(True))).scalar_one_or_none()
    if not p or p.revoked_at:
        raise NotFoundError("Portfolio not found or sharing revoked")
    items = db.execute(select(PortfolioItem).where(PortfolioItem.portfolio_id == p.id,
                                                   PortfolioItem.is_approved.is_(True))).scalars().all()
    skills = [{"skill_id": i.ref_id, "skill_name": i.title, "summary": i.summary} for i in items if i.item_type == "skill"]
    projects = [{"title": i.title, "summary": i.summary} for i in items if i.item_type == "project"]
    certificates = [{"title": i.title, "summary": i.summary} for i in items if i.item_type == "certificate"]
    evidence = [{"title": i.title, "summary": i.summary} for i in items if i.item_type == "evidence"]
    readiness = None
    if p.settings.get("include_readiness", True):
        rid = target_role_id(db, p.student_id)
        reqs = requirements_for_role(db, rid) if rid else []
        if reqs:
            r = calculate_readiness(reqs, user_skills_map(db, p.student_id))
            readiness = {"role_title": r["role_title"], "readiness_percentage": r["readiness_percentage"]}
    return {"display_name": p.display_name, "consent_at": p.consent_at.isoformat() if p.consent_at else None,
            "verified_skills": skills, "top_projects": projects, "certificates": certificates,
            "evidence_summaries": evidence, "target_role_readiness": readiness,
            "radar": [{"skill": s["skill_name"], "summary": s["summary"]} for s in skills],
            "notice": "Read-only public view. Contains only student-approved verified information."}


@router.get("/certificates/me")
def my_certificates(ctx: CurrentUser = Depends(require_any), db: Session = Depends(get_db)):
    rows = db.execute(select(Certificate).where(Certificate.student_id == ctx.id)
                      .order_by(Certificate.issued_at.desc())).scalars().all()
    courses = {c.id: c.title for c in db.execute(select(Course)).scalars().all()}
    return {"items": [{"id": c.id, "code": c.code, "title": c.title,
                       "course_title": courses.get(c.course_id), "status": c.status,
                       "issued_at": c.issued_at.isoformat() if c.issued_at else None} for c in rows]}


@router.get("/certificates/{certificate_id}/pdf")
def certificate_pdf(certificate_id: str, ctx: CurrentUser = Depends(require_any), db: Session = Depends(get_db)):
    c = db.get(Certificate, certificate_id)
    if not c or (c.student_id != ctx.id and not ctx.is_admin):
        raise NotFoundError("Certificate not found")
    course = db.get(Course, c.course_id)
    pdf = build_certificate_pdf({"student_name": ctx.full_name, "course_title": course.title if course else c.title,
                                 "issued_at": c.issued_at.isoformat() if c.issued_at else "",
                                 "code": c.code,
                                 "verification_url": f"{settings.public_base_url}/verify-certificate?code={c.code}"})
    return Response(content=pdf, media_type="application/pdf",
                     headers={"Content-Disposition": f'attachment; filename="certificate-{c.code}.pdf"'})


@router.get("/certificates/verify/{code}")
def verify_certificate(code: str, db: Session = Depends(get_db)):
    c = db.execute(select(Certificate).where(Certificate.code == code)).scalar_one_or_none()
    if not c or c.status != "active":
        return {"valid": False, "message": "Certificate code not found or revoked."}
    u = db.get(__import__("app.models.identity", fromlist=["User"]).User, c.student_id)
    course = db.get(Course, c.course_id)
    return {"valid": True, "code": c.code, "title": c.title,
            "student_name": u.full_name if u else "", "course_title": course.title if course else "",
            "issued_at": c.issued_at.isoformat() if c.issued_at else None,
            "status": c.status}


@router.get("/skill-passport/me/pdf")
def skill_passport_pdf(ctx: CurrentUser = Depends(require_student), db: Session = Depends(get_db)):
    skills = []
    names = {s.id: s.name for s in db.execute(select(Skill)).scalars().all()}
    fresh = {f.skill_id: f for f in db.execute(
        select(SkillFreshness).where(SkillFreshness.student_id == ctx.id)).scalars().all()}
    for u in db.execute(select(UserSkill).where(UserSkill.student_id == ctx.id)).scalars().all():
        f = fresh.get(u.skill_id)
        skills.append({"skill_name": names.get(u.skill_id, u.skill_id), "verified_score": u.verified_score,
                       "level": u.level, "evidence_count": u.evidence_count,
                       "freshness": "needs refresh" if f and f.needs_refresh else "fresh"})
    ev = db.execute(select(SkillEvidence).where(SkillEvidence.student_id == ctx.id,
                                                 SkillEvidence.status == "verified")
                    .order_by(SkillEvidence.verified_at.desc()).limit(30)).scalars().all()
    certs = db.execute(select(Certificate).where(Certificate.student_id == ctx.id,
                                                 Certificate.status == "active")).scalars().all()
    rid = target_role_id(db, ctx.id)
    reqs = requirements_for_role(db, rid) if rid else []
    readiness = calculate_readiness(reqs, user_skills_map(db, ctx.id))
    role = db.get(__import__("app.models.competency", fromlist=["JobRole"]).JobRole, rid) if rid else None
    verification_id = hashlib.sha256(f"{ctx.id}:{settings.secret_key}".encode()).hexdigest()[:20].upper()
    generated_at = datetime.now(timezone.utc)
    payload = {
        "student_name": ctx.full_name, "role_title": role.title if role else None,
        "readiness_percentage": readiness["readiness_percentage"], "skills": skills,
        "evidence": [{"skill_name": names.get(e.skill_id, e.skill_id), "score": e.score,
                       "max_score": e.max_score, "source_type": e.source_type,
                       "verified_at": e.verified_at.isoformat() if e.verified_at else ""} for e in ev],
        "certificates": [{"title": c.title, "code": c.code} for c in certs],
        "generated_at": generated_at.isoformat(), "verification_id": verification_id,
    }
    s = db.execute(select(SystemSetting).where(SystemSetting.key == f"passport:{verification_id}")).scalar_one_or_none()
    if not s:
        s = SystemSetting(key=f"passport:{verification_id}")
        db.add(s)
    s.value = {"student_id": ctx.id, "student_name": ctx.full_name,
               "generated_at": generated_at.isoformat(), "readiness_percentage": readiness["readiness_percentage"],
               "verified_evidence_count": len(ev)}
    s.updated_by = ctx.id
    record_audit(db, actor_id=ctx.id, action="skill_passport_generated", resource_type="passport",
                 resource_id=verification_id)
    db.flush()
    pdf = build_skill_passport(payload)
    return Response(content=pdf, media_type="application/pdf",
                     headers={"Content-Disposition": 'attachment; filename="skill-passport.pdf"'})


@router.get("/public/passports/{verification_id}")
def verify_passport(verification_id: str, db: Session = Depends(get_db)):
    s = db.execute(select(SystemSetting).where(SystemSetting.key == f"passport:{verification_id.upper()}")).scalar_one_or_none()
    if not s:
        return {"valid": False, "message": "Unknown verification identifier."}
    return {"valid": True, "verification_id": verification_id.upper(),
            "student_name": s.value.get("student_name"), "generated_at": s.value.get("generated_at"),
            "readiness_percentage": s.value.get("readiness_percentage"),
            "verified_evidence_count": s.value.get("verified_evidence_count"),
            "note": "Confirms a passport was generated from authenticated student data; no private assessment responses are exposed."}
