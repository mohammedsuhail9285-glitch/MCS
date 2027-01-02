from __future__ import annotations

from app.core.security import decode_access_token


def test_register_login_me_and_profile(client):
    r = client.post("/api/v1/auth/register", json={
        "email": "new.learner@example.org", "password": "NewPass123", "full_name": "New Learner",
        "locale": "ta", "phone": "9000000000"})
    assert r.status_code == 201, r.text
    body = r.json()
    assert body["user"]["roles"] == ["student"] and body["user"]["locale"] == "ta"
    assert "password" not in body["user"]
    h = {"Authorization": f"Bearer {body['access_token']}"}
    me = client.get("/api/v1/auth/me", headers=h)
    assert me.status_code == 200 and me.json()["email"] == "new.learner@example.org"
    patch = client.patch("/api/v1/auth/me", headers=h, json={"display_name": "Tamil Learner", "locale": "hi"})
    assert patch.status_code == 200 and patch.json()["locale"] == "hi"
    payload = decode_access_token(body["access_token"])
    assert payload["type"] == "access" and payload["roles"] == ["student"]


def test_register_rejects_weak_password_and_duplicate(client):
    assert client.post("/api/v1/auth/register", json={
        "email": "weak@example.org", "password": "short", "full_name": "Weak"}).status_code == 422
    first = client.post("/api/v1/auth/register", json={
        "email": "dupe@example.org", "password": "Strong123", "full_name": "Dupe"})
    assert first.status_code == 201
    assert client.post("/api/v1/auth/register", json={
        "email": "dupe@example.org", "password": "Strong123", "full_name": "Dupe"}).status_code == 409


def test_login_wrong_password_and_unknown_user(client):
    assert client.post("/api/v1/auth/login", json={
        "email": "demo.student@capacityconnect.dev", "password": "wrong"}).status_code == 401
    assert client.post("/api/v1/auth/login", json={
        "email": "nobody@example.org", "password": "whatever"}).status_code == 401


def test_refresh_rotation_logout_and_reuse_detection(client, student):
    login = client.post("/api/v1/auth/login", json={
        "email": "demo.student@capacityconnect.dev", "password": "Demo@Student123"})
    original = login.json()["refresh_token"]
    r = client.post("/api/v1/auth/refresh", json={"refresh_token": original})
    assert r.status_code == 200, r.text
    rotated = r.json()["refresh_token"]
    assert rotated != original
    reused = client.post("/api/v1/auth/refresh", json={"refresh_token": original})
    assert reused.status_code == 401
    # Reuse detection revokes the rotated token too.
    assert client.post("/api/v1/auth/refresh", json={"refresh_token": rotated}).status_code == 401
    out = client.post("/api/v1/auth/logout", headers=student, json={"refresh_token": rotated})
    assert out.status_code == 200


def test_protected_routes_require_token(client):
    assert client.get("/api/v1/auth/me").status_code == 401
    assert client.get("/api/v1/skill-twin/me").status_code == 401
    assert client.get("/api/v1/auth/me", headers={"Authorization": "Bearer nonsense"}).status_code == 401


def test_password_reset_workflow(client):
    r = client.post("/api/v1/auth/password/forgot", json={"email": "demo.student@capacityconnect.dev"})
    assert r.status_code == 200
    token = r.json().get("dev_reset_token")
    assert token, "documented local-development transport must return a token when EMAIL_BACKEND=log"
    assert client.post("/api/v1/auth/password/reset", json={"token": token, "password": "Changed123"}).status_code == 200
    assert client.post("/api/v1/auth/password/reset", json={"token": token, "password": "Changed123"}).status_code == 422
    assert client.post("/api/v1/auth/login", json={
        "email": "demo.student@capacityconnect.dev", "password": "Changed123"}).status_code == 200


def test_password_reset_does_not_enumerate_accounts(client):
    a = client.post("/api/v1/auth/password/forgot", json={"email": "unknown@example.org"})
    assert a.status_code == 200 and "dev_reset_token" not in a.json()
