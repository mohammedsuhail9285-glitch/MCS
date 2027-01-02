"""Real PostgreSQL 16 integration: migrations + HTTP journey (not a mocked database)."""
from __future__ import annotations

import os
import subprocess
import sys
import tempfile
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
pgserver = pytest.importorskip("pgserver", reason="pgserver wheel not installed")

SCRIPT = r'''
import os, sys
from app.db.session import SessionLocal, engine
from app.db.bootstrap import ensure_roles
from app.db.seed import seed
from fastapi.testclient import TestClient
from app.main import app

db = SessionLocal()
ensure_roles(db)
seed(db)
db.commit()
db.close()
c = TestClient(app, raise_server_exceptions=False)
assert c.get("/health").json()["status"] == "ok"
r = c.post("/api/v1/auth/login", json={"email": "demo.student@capacityconnect.dev", "password": "Demo@Student123"})
assert r.status_code == 200, r.text
h = {"Authorization": "Bearer " + r.json()["access_token"]}
twin = c.get("/api/v1/skill-twin/me", headers=h)
assert twin.status_code == 200 and twin.json()["summary"]["verified_competencies"] >= 4, twin.text
assert c.get("/api/v1/courses", headers=h).json()["total"] >= 4
assert c.get("/api/v1/students/me/role-readiness", headers=h).json()["selected"] is True
reg = c.post("/api/v1/auth/register", json={"email": "pg.user@example.org", "password": "PgPass123", "full_name": "PG User"})
assert reg.status_code == 201, reg.text
assert c.get("/api/v1/admin/analytics", headers={"Authorization": "Bearer " + c.post("/api/v1/auth/login", json={"email":"demo.admin@capacityconnect.dev","password":"Demo@Admin123"}).json()["access_token"]}).status_code == 200
print("POSTGRES_OK")
'''


def test_full_stack_against_real_postgresql():
    with tempfile.TemporaryDirectory(prefix="cc-pg-") as tmp:
        server = pgserver.get_server(tmp)
        uri = server.get_uri()
        db_url = uri.replace("postgresql://", "postgresql+psycopg://", 1)
        try:
            env = {**os.environ, "DATABASE_URL": db_url, "APP_ENV": "testing", "DEMO_MODE": "true",
                   "SECRET_KEY": "postgres-test-secret-key-1234567890-abcdef",
                   "LOCAL_STORAGE_DIR": str(Path(tmp) / "storage"),
                   "PYTHONPATH": str(ROOT / "backend")}
            mig = subprocess.run([sys.executable, "-m", "alembic", "-c", "alembic.ini", "upgrade", "head"],
                                 cwd=ROOT, env=env, capture_output=True, text=True, timeout=180)
            assert mig.returncode == 0, mig.stdout + mig.stderr
            run = subprocess.run([sys.executable, "-c", SCRIPT], cwd=ROOT, env=env,
                                 capture_output=True, text=True, timeout=180)
            assert run.returncode == 0, run.stdout + run.stderr
            assert "POSTGRES_OK" in run.stdout
        finally:
            server.cleanup()
