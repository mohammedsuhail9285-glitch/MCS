from __future__ import annotations

from sqlalchemy import func, select

from app.db.session import SessionLocal
from app.models.identity import StudentProfile, TrainerProfile, User


def test_demo_seed_counts_and_labels():
    db = SessionLocal()
    try:
        assert db.scalar(select(func.count()).select_from(User)) == 8
        assert db.scalar(select(func.count()).select_from(StudentProfile)) == 5
        assert db.scalar(select(func.count()).select_from(TrainerProfile)) == 2
        assert db.scalar(select(func.count()).select_from(User).where(User.is_demo.is_(True))) == 8
    finally:
        db.close()
