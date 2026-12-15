"""Pytest fixtures: isolated temporary database + full synthetic demo seed per test."""
from __future__ import annotations

import os
import tempfile
from pathlib import Path

import pytest

_TMP = Path(tempfile.mkdtemp(prefix="cc-tests-"))
_DB = _TMP / "test.db"
os.environ["DATABASE_URL"] = f"sqlite:///{_DB}"
os.environ["APP_ENV"] = "testing"
os.environ["DEMO_MODE"] = "true"
os.environ["SECRET_KEY"] = "test-secret-key-with-more-than-32-characters-1234567890"
os.environ["LOCAL_STORAGE_DIR"] = str(_TMP / "storage")
os.environ["RATE_LIMIT_PER_MINUTE"] = "1000"

from app.core.config import settings  # noqa: E402
settings.database_url = os.environ["DATABASE_URL"]
settings.local_storage_dir = os.environ["LOCAL_STORAGE_DIR"]
settings.rate_limit_per_minute = 1000

from app.db.base import Base  # noqa: E402
from app.db.bootstrap import ensure_roles  # noqa: E402
from app.db.session import SessionLocal, engine  # noqa: E402
import app.models  # noqa: E402,F401
from app.db.seed import seed  # noqa: E402
from app.core.rate_limit import reset as reset_rate_limit  # noqa: E402


@pytest.fixture(autouse=True)
def fresh_db():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    db = SessionLocal()
    ensure_roles(db)
    seed(db)
    db.commit()
    db.close()
    reset_rate_limit()
    yield
    db = SessionLocal()
    db.close()


@pytest.fixture
def client():
    from fastapi.testclient import TestClient
    from app.main import app
    with TestClient(app, raise_server_exceptions=False) as c:
        yield c


@pytest.fixture
def student(client):
    r = client.post("/api/v1/auth/login", json={
        "email": "demo.student@capacityconnect.dev", "password": "Demo@Student123"})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


@pytest.fixture
def trainer(client):
    r = client.post("/api/v1/auth/login", json={
        "email": "demo.trainer@capacityconnect.dev", "password": "Demo@Trainer123"})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


@pytest.fixture
def admin(client):
    r = client.post("/api/v1/auth/login", json={
        "email": "demo.admin@capacityconnect.dev", "password": "Demo@Admin123"})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def first(client, headers, path, key="id", **params):
    r = client.get(path, headers=headers, params=params)
    assert r.status_code == 200, (path, r.text)
    return r.json()["items"][0]


def project_submission(client, student, trainer):
    a = [x for x in client.get("/api/v1/assessments", headers=student).json()["items"] if x["type"] == "project"][0]
    r = client.post(f"/api/v1/assessments/{a['id']}/submissions", headers=student,
                    data={"title": "Test project", "description": "integration test"},
                    files={"file": ("project.txt", b"REST API project evidence", "text/plain")})
    assert r.status_code == 201, r.text
    rubric = client.get(f"/api/v1/assessments/{a['id']}", headers=trainer).json()["rubric"]
    scores = [{"criterion_id": c["id"], "score": c["max_score"] * 0.9, "feedback": "solid"}
              for c in rubric["criteria"]]
    return r.json(), rubric, scores
