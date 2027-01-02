"""Audit logging helper (admin-only read via /admin/audit-logs)."""
from __future__ import annotations

from typing import Any

from sqlalchemy.orm import Session

from app.models.identity import AuditLog


def record_audit(
    db: Session,
    *,
    actor_id: str | None,
    action: str,
    resource_type: str,
    resource_id: str | None = None,
    details: dict[str, Any] | None = None,
    ip: str | None = None,
) -> AuditLog:
    log = AuditLog(
        actor_id=actor_id,
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        details=details or {},
        ip=ip,
    )
    db.add(log)
    return log
