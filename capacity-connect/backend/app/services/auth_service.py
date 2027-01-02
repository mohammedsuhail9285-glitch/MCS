"""Token issuing, rotation and user serialization."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.audit import record_audit
from app.core.config import settings
from app.core.errors import UnauthorizedError
from app.core.permissions import get_roles
from app.core.security import (
    create_access_token, hash_token, new_refresh_token, refresh_expiry,
)
from app.models.identity import RefreshToken, User


def _aware(dt: datetime | None) -> datetime | None:
    if dt is not None and dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def issue_tokens(db: Session, user: User, user_agent: str = "") -> dict[str, Any]:
    roles = get_roles(db, user.id)
    access, _ = create_access_token(user.id, roles)
    raw = new_refresh_token()
    db.add(RefreshToken(
        user_id=user.id, token_hash=hash_token(raw), expires_at=refresh_expiry(),
        user_agent=user_agent[:300],
    ))
    record_audit(db, actor_id=user.id, action="token_issued", resource_type="user", resource_id=user.id)
    db.flush()
    return {
        "access_token": access, "refresh_token": raw, "token_type": "bearer",
        "expires_in": settings.access_token_minutes * 60, "user": user_out(db, user),
    }


def rotate_tokens(db: Session, raw: str, user_agent: str = "") -> dict[str, Any]:
    token_hash = hash_token(raw)
    row = db.execute(select(RefreshToken).where(RefreshToken.token_hash == token_hash)).scalar_one_or_none()
    if not row:
        raise UnauthorizedError("Invalid refresh token")
    if row.revoked_at is not None:
        # Reuse detection: revoke every active token of that user.
        for other in db.execute(
            select(RefreshToken).where(RefreshToken.user_id == row.user_id, RefreshToken.revoked_at.is_(None))
        ).scalars().all():
            other.revoked_at = datetime.now(timezone.utc)
        record_audit(db, actor_id=row.user_id, action="refresh_token_reuse_detected",
                     resource_type="user", resource_id=row.user_id)
        # Security-critical: this request will end in a 401 (rolled back by the
        # request transaction middleware), so commit the revocation explicitly.
        db.commit()
        raise UnauthorizedError("Refresh token reuse detected; please log in again")
    if (_aware(row.expires_at) or datetime.now(timezone.utc)) <= datetime.now(timezone.utc):
        raise UnauthorizedError("Refresh token expired")
    user = db.get(User, row.user_id)
    if not user or user.status != "active":
        raise UnauthorizedError("Account is not active")
    new_raw = new_refresh_token()
    row.revoked_at = datetime.now(timezone.utc)
    row.replaced_by = hash_token(new_raw)
    db.add(RefreshToken(
        user_id=user.id, token_hash=hash_token(new_raw), expires_at=refresh_expiry(),
        user_agent=user_agent[:300],
    ))
    roles = get_roles(db, user.id)
    access, _ = create_access_token(user.id, roles)
    db.flush()
    return {
        "access_token": access, "refresh_token": new_raw, "token_type": "bearer",
        "expires_in": settings.access_token_minutes * 60, "user": user_out(db, user),
    }


def revoke_token(db: Session, raw: str) -> bool:
    row = db.execute(
        select(RefreshToken).where(RefreshToken.token_hash == hash_token(raw))
    ).scalar_one_or_none()
    if not row:
        return False
    row.revoked_at = datetime.now(timezone.utc)
    db.flush()
    return True


def user_out(db: Session, user: User) -> dict[str, Any]:
    return {
        "id": user.id, "email": user.email, "full_name": user.full_name,
        "phone": user.phone, "locale": user.locale, "status": user.status,
        "is_demo": user.is_demo, "roles": get_roles(db, user.id),
        "created_at": user.created_at.isoformat() if user.created_at else None,
    }
