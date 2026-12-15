from __future__ import annotations

import importlib
import os

from app.core.config import Settings


def test_dev_demo_accounts_use_configured_credentials(client):
    r = client.get("/api/v1/auth/demo/accounts")
    assert r.status_code == 200
    accounts = r.json()["accounts"]
    assert {a["role"] for a in accounts} == {"student", "trainer", "admin"}
    assert "SYNTHETIC DEMO DATA" in r.json()["notice"]
    for a in accounts:
        login = client.post("/api/v1/auth/login", json={"email": a["email"], "password": a["password"]})
        assert login.status_code == 200, (a, login.text)


def test_production_config_rejects_insecure_defaults():
    bad = Settings(app_env="production", demo_mode=True, secret_key="short",
                    database_url="sqlite:///./x.db", cors_origins="*")
    try:
        bad.validate_production()
        raise AssertionError("production validation should fail")
    except RuntimeError as e:
        text = str(e)
        assert "DEMO_MODE" in text and "SECRET_KEY" in text and "DATABASE_URL" in text and "CORS" in text
    good = Settings(app_env="production", demo_mode=False,
                    secret_key="a" * 48, database_url="postgresql+psycopg://u:p@db/x",
                    cors_origins="https://app.example.org")
    good.validate_production()


def test_production_disables_demo_endpoints_and_seed(monkeypatch):
    """Simulate production configuration without reloading the whole application."""
    from app.core.config import settings
    import app.api.v1.endpoints.auth as auth_mod
    import app.db.seed as seed_mod
    from app.core.errors import NotFoundError
    monkeypatch.setattr(settings, "app_env", "production")
    monkeypatch.setattr(settings, "demo_mode", False)
    assert settings.is_production and not settings.is_demo_enabled
    try:
        auth_mod.demo_accounts()
        raise AssertionError("demo accounts must be disabled in production")
    except NotFoundError:
        pass
    try:
        seed_mod.seed(None)
        raise AssertionError("demo seed must be refused in production")
    except RuntimeError:
        pass


def test_public_runtime_config_alias_exposes_flags_only(client):
    r = client.get("/api/v1/config")
    assert r.status_code == 200
    body = r.json()
    assert body["demo_enabled"] is True and body["languages"] == ["en", "ta", "hi"]
    assert "secret" not in r.text.lower() and "password" not in r.text.lower()
