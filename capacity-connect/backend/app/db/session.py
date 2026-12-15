"""Database engine/session. SQLite is the zero-config dev fallback; PostgreSQL is primary."""
from __future__ import annotations

from collections.abc import Generator
from pathlib import Path

from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings


def _make_engine(url: str):
    if url.startswith("sqlite"):
        connect_args = {"check_same_thread": False}
        eng = create_engine(url, connect_args=connect_args, pool_pre_ping=True, future=True)

        @event.listens_for(eng, "connect")
        def _fk_on(dbapi_conn, _):  # pragma: no cover - sqlite only
            cur = dbapi_conn.cursor()
            cur.execute("PRAGMA foreign_keys=ON")
            cur.close()

        return eng
    return create_engine(url, pool_pre_ping=True, future=True, pool_size=5, max_overflow=10)


engine = _make_engine(settings.database_url)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False, class_=Session)


def get_db(request=None) -> Generator[Session, None, None]:
    """Yield the per-request session created by the transaction middleware.

    The middleware commits on a 2xx/3xx response and rolls back on errors, so
    partial writes from a failed request are never persisted.
    """
    from fastapi import Request
    if isinstance(request, Request) and hasattr(request.state, "db"):
        yield request.state.db
        return
    db = SessionLocal()
    try:
        yield db
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def create_schema() -> None:
    """Test/dev convenience ONLY. Production uses Alembic migrations."""
    from app.db.base import Base
    import app.models  # noqa: F401  (registers all tables)

    if settings.database_url.startswith("sqlite"):
        path = settings.database_url.split("///")[-1]
        if path and path != ":memory:":
            Path(path).parent.mkdir(parents=True, exist_ok=True)
    Base.metadata.create_all(bind=engine)
