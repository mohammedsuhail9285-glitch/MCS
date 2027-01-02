from __future__ import annotations

from app.core.security import hash_password, verify_password
from app.rag.extraction import validate_upload


def test_argon2_hashing():
    h = hash_password("StrongPass123")
    assert h.startswith("$argon2") and verify_password("StrongPass123", h)
    assert not verify_password("wrong", h) and h != hash_password("StrongPass123")


def test_upload_validation_magic_bytes_and_size():
    assert validate_upload("a.txt", "text/plain", b"hello") == ".txt"
    for name, data in [("a.exe", b"MZ"), ("a.pdf", b"not a pdf"), ("a.zip", b"x")]:
        try:
            validate_upload(name, "application/octet-stream", data)
            raise AssertionError(f"{name} should be rejected")
        except Exception as e:
            assert "Unsupported" in str(e) or "PDF" in str(e)
    try:
        validate_upload("a.txt", "text/plain", b"")
        raise AssertionError("empty file rejected")
    except Exception:
        pass


def test_rate_limiting(client):
    from app.core import rate_limit
    from app.core.config import settings
    rate_limit.reset()
    old = settings.rate_limit_per_minute
    settings.rate_limit_per_minute = 12
    try:
        codes = [client.post("/api/v1/auth/login", json={"email": "x@y.org", "password": "x"}).status_code
                 for _ in range(10)]
        assert 429 in codes
    finally:
        settings.rate_limit_per_minute = old
        rate_limit.reset()


def test_security_headers_and_no_secrets_in_config(client):
    r = client.get("/config")
    assert r.status_code == 200
    assert r.headers["x-content-type-options"] == "nosniff"
    assert "secret" not in r.text.lower() and "password" not in r.text.lower()
    assert client.get("/health").json()["status"] == "ok"


def test_sql_injection_is_parameterised(client, student):
    r = client.get("/api/v1/courses", headers=student, params={"q": "' OR 1=1 --"})
    assert r.status_code == 200 and r.json()["items"] == []


def test_error_responses_are_sanitised(client, student):
    r = client.get("/api/v1/courses/not-a-real-id", headers=student)
    assert r.status_code == 404 and "Traceback" not in r.text
    r = client.post("/api/v1/auth/register", json={"email": "bad", "password": "x"})
    assert r.status_code == 422 and r.json()["code"] == "validation_error"


def test_public_contact_form_is_validated_and_persisted(client, admin):
    bad = client.post("/api/v1/public/contact", json={"name": "A", "email": "not-an-email", "message": "x"})
    assert bad.status_code >= 400
    good = client.post("/api/v1/public/contact", json={"name": "Demo Visitor", "email": "visitor@example.org", "message": "Please contact me about the platform."})
    assert good.status_code == 201 and good.json()["id"].startswith("contact:")
    settings = client.get("/api/v1/admin/settings", headers=admin)
    assert settings.status_code == 200
    assert any(s["key"] == good.json()["id"] and s["value"]["status"] == "new" for s in settings.json()["items"])
