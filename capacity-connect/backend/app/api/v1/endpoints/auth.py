"""Authentication, profile, password recovery and development-only demo access."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.audit import record_audit
from app.core.config import settings
from app.core.errors import ConflictError, NotFoundError, UnauthorizedError, ValidationError
from app.core.permissions import CurrentUser, get_current_user, get_roles
from app.core.rate_limit import enforce_auth
from app.core.security import hash_password, hash_token, new_refresh_token, secure_random_slug, verify_password
from app.db.session import get_db
from app.models.identity import (
    Institution, PasswordResetToken, Role, StudentProfile, User, UserRole,
)
from app.schemas.auth import (
    DemoAccountOut, DemoAccountsOut, ForgotPasswordIn, LoginIn, ProfileUpdateIn,
    RefreshIn, RegisterIn, ResetPasswordIn, TokenOut, UserOut,
)
from app.services.auth_service import issue_tokens, revoke_token, rotate_tokens, user_out
from app.services.notifications import notify

router = APIRouter(prefix="/auth", tags=["auth"])


def _send_reset_email(email: str, token: str) -> None:
    link = f"{settings.public_base_url}/reset-password?token={token}"
    if settings.email_backend == "smtp" and settings.smtp_host:
        import smtplib
        from email.message import EmailMessage
        msg = EmailMessage()
        msg["Subject"] = "CAPACITY CONNECT password reset"
        msg["From"] = settings.email_from
        msg["To"] = email
        msg.set_content(f"Use this link within 30 minutes: {link}")
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as s:
            s.starttls()
            if settings.smtp_user:
                s.login(settings.smtp_user, settings.smtp_password)
            s.send_message(msg)
    else:
        import logging
        logging.getLogger("capacity_connect").info("DEV password reset link for %s: %s", email, link)


@router.post("/register", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterIn, request: Request, db: Session = Depends(get_db)):
    enforce_auth(request)
    email = payload.email.lower().strip()
    if db.execute(select(User).where(User.email == email)).scalar_one_or_none():
        raise ConflictError("An account with this email already exists")
    role = db.execute(select(Role).where(Role.name == "student")).scalar_one_or_none()
    if not role:
        raise ValidationError("Roles are not initialised; run database migrations and bootstrap")
    institution = None
    if payload.institution_code:
        institution = db.execute(
            select(Institution).where(Institution.code == payload.institution_code)
        ).scalar_one_or_none()
    user = User(
        email=email, password_hash=hash_password(payload.password),
        full_name=payload.full_name.strip(), phone=payload.phone, locale=payload.locale,
    )
    db.add(user)
    db.flush()
    db.add(UserRole(user_id=user.id, role_id=role.id))
    db.add(StudentProfile(user_id=user.id, institution_id=institution.id if institution else None,
                          display_name=user.full_name, public_name=user.full_name))
    db.flush()  # roles must be visible before the access token is signed
    record_audit(db, actor_id=user.id, action="user_registered", resource_type="user", resource_id=user.id)
    notify(db, user_id=user.id, type="welcome", title="Welcome to CAPACITY CONNECT",
           body="Complete onboarding, choose a target role, and take an assessment to build your Skill Twin.",
           link="/app/role-readiness")
    return issue_tokens(db, user, request.headers.get("user-agent", ""))


@router.post("/login", response_model=TokenOut)
def login(payload: LoginIn, request: Request, db: Session = Depends(get_db)):
    enforce_auth(request)
    user = db.execute(select(User).where(User.email == payload.email.lower().strip())).scalar_one_or_none()
    if not user or not verify_password(payload.password, user.password_hash):
        raise UnauthorizedError("Incorrect email or password")
    if user.status != "active":
        raise UnauthorizedError("This account is suspended")
    user.last_login_at = datetime.now(timezone.utc)
    record_audit(db, actor_id=user.id, action="login", resource_type="user", resource_id=user.id,
                 ip=request.client.host if request.client else None)
    return issue_tokens(db, user, request.headers.get("user-agent", ""))


@router.post("/refresh", response_model=TokenOut)
def refresh(payload: RefreshIn, request: Request, db: Session = Depends(get_db)):
    enforce_auth(request)
    return rotate_tokens(db, payload.refresh_token, request.headers.get("user-agent", ""))


@router.post("/logout")
def logout(payload: RefreshIn, ctx: CurrentUser = Depends(get_current_user), db: Session = Depends(get_db)):
    ok = revoke_token(db, payload.refresh_token)
    record_audit(db, actor_id=ctx.id, action="logout", resource_type="user", resource_id=ctx.id)
    return {"message": "Logged out", "revoked": ok}


@router.get("/me", response_model=UserOut)
def me(ctx: CurrentUser = Depends(get_current_user), db: Session = Depends(get_db)):
    return user_out(db, ctx.user)


@router.patch("/me", response_model=UserOut)
def update_me(payload: ProfileUpdateIn, ctx: CurrentUser = Depends(get_current_user), db: Session = Depends(get_db)):
    data = payload.model_dump(exclude_none=True)
    profile = db.execute(select(StudentProfile).where(StudentProfile.user_id == ctx.id)).scalar_one_or_none()
    for key in ("full_name", "phone", "locale"):
        if key in data:
            setattr(ctx.user, key, data[key])
    if profile:
        for key in ("display_name", "bio", "onboarding_completed"):
            if key in data:
                setattr(profile, key, data[key])
    record_audit(db, actor_id=ctx.id, action="profile_updated", resource_type="user", resource_id=ctx.id,
                 details=data)
    db.flush()
    return user_out(db, ctx.user)


@router.get("/demo/accounts", response_model=DemoAccountsOut)
def demo_accounts():
    """Development-only. Never returns credentials in production."""
    if not settings.is_demo_enabled:
        raise NotFoundError("Demo access is disabled")
    return DemoAccountsOut(
        enabled=True,
        notice="SYNTHETIC DEMO DATA — development only. These credentials call the real authentication API.",
        accounts=[
            DemoAccountOut(role="student", label="Demo Student", email=settings.demo_student_email,
                           password=settings.demo_student_password),
            DemoAccountOut(role="trainer", label="Demo Trainer", email=settings.demo_trainer_email,
                           password=settings.demo_trainer_password),
            DemoAccountOut(role="admin", label="Demo Admin", email=settings.demo_admin_email,
                           password=settings.demo_admin_password),
        ],
    )


@router.post("/password/forgot")
def forgot_password(payload: ForgotPasswordIn, request: Request, db: Session = Depends(get_db)):
    enforce_auth(request)
    user = db.execute(select(User).where(User.email == payload.email.lower())).scalar_one_or_none()
    # Same response regardless of existence (no account enumeration).
    if user:
        token = new_refresh_token()
        db.add(PasswordResetToken(user_id=user.id, token_hash=hash_token(token),
                                  expires_at=datetime.now(timezone.utc) + timedelta(minutes=30)))
        record_audit(db, actor_id=user.id, action="password_reset_requested", resource_type="user", resource_id=user.id)
        _send_reset_email(user.email, token)
        db.flush()
    out = {"message": "If the account exists, a reset link has been issued."}
    if user and not settings.is_production and settings.email_backend == "log":
        out["dev_reset_token"] = token  # documented local-development alternative
    return out


@router.post("/password/reset")
def reset_password(payload: ResetPasswordIn, db: Session = Depends(get_db)):
    row = db.execute(
        select(PasswordResetToken).where(PasswordResetToken.token_hash == hash_token(payload.token))
    ).scalar_one_or_none()
    now = datetime.now(timezone.utc)
    if not row or row.used_at or (row.expires_at and row.expires_at.replace(tzinfo=timezone.utc) < now):
        raise ValidationError("Reset link is invalid or expired")
    user = db.get(User, row.user_id)
    if not user:
        raise NotFoundError("Account not found")
    user.password_hash = hash_password(payload.password)
    row.used_at = now
    record_audit(db, actor_id=user.id, action="password_reset", resource_type="user", resource_id=user.id)
    db.flush()
    return {"message": "Password updated. Please log in."}
