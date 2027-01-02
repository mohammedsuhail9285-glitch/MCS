"""Idempotent role bootstrap (never touches existing user data)."""
from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.identity import Role

ROLES = {
    "student": "Learner: assessments, Skill Twin, portfolio",
    "trainer": "Course owner, evaluator, cohort analytics",
    "admin": "Platform administration and governance",
}


def ensure_roles(db: Session) -> None:
    existing = {r.name for r in db.execute(select(Role)).scalars().all()}
    for name, description in ROLES.items():
        if name not in existing:
            db.add(Role(name=name, description=description))
    db.flush()
