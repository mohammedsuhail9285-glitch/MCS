"""Alembic migrations must build the schema from scratch on a fresh database."""
from __future__ import annotations

import os
import sqlite3
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def test_alembic_upgrade_from_empty_database():
    with tempfile.TemporaryDirectory(prefix="cc-migration-") as tmp:
        db = Path(tmp) / "fresh.db"
        env = {**os.environ, "DATABASE_URL": f"sqlite:///{db}", "APP_ENV": "testing",
               "DEMO_MODE": "true", "PYTHONPATH": str(ROOT / "backend")}
        r = subprocess.run([sys.executable, "-m", "alembic", "-c", "alembic.ini", "upgrade", "head"],
                           cwd=ROOT, env=env, capture_output=True, text=True, timeout=120)
        assert r.returncode == 0, r.stdout + r.stderr
        con = sqlite3.connect(db)
        tables = [x[0] for x in con.execute("select name from sqlite_master where type='table'")]
        con.close()
        assert "users" in tables and "skill_evidence" in tables and "document_embeddings" in tables
        assert "role_readiness_snapshots" in tables and len(tables) >= 60
        r2 = subprocess.run([sys.executable, "-m", "alembic", "-c", "alembic.ini", "current"],
                             cwd=ROOT, env=env, capture_output=True, text=True, timeout=60)
        assert r2.returncode == 0, r2.stdout + r2.stderr
