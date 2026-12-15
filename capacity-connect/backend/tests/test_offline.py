from __future__ import annotations


def _course(client, student):
    return next(c for c in client.get("/api/v1/courses", headers=student).json()["items"]
                if "Databases" in c["title"])


def test_offline_pack_content_versioning_and_download(client, student):
    c = _course(client, student)
    p1 = client.post("/api/v1/offline-packs", headers=student, json={"course_id": c["id"]}).json()
    assert p1["version"] == 1 and p1["checksum"] and p1["items"]
    p2 = client.post("/api/v1/offline-packs", headers=student, json={"course_id": c["id"]}).json()
    assert p2["version"] == 2
    d = client.get(f"/api/v1/offline-packs/{p2['id']}/download", headers=student)
    assert d.status_code == 200 and d.headers["x-pack-version"] == "2"
    pack = d.json()
    assert pack["lesson_summaries"] and pack["practice_questions"] and "policy" in pack
    assert all("is_correct" not in str(q) and "correct" not in str(q).lower() for q in pack["practice_questions"])
    assert "NEVER marked as verified" in pack["policy"]
    listing = client.get("/api/v1/offline-packs", headers=student).json()
    assert any(i["is_latest"] for i in listing["items"])


def test_sync_never_creates_verified_evidence(client, student):
    c = _course(client, student)
    p = client.post("/api/v1/offline-packs", headers=student, json={"course_id": c["id"]}).json()
    detail = client.get(f"/api/v1/courses/{c['id']}", headers=student).json()
    lesson = detail["modules"][0]["lessons"][0]["id"]
    before = client.get("/api/v1/skill-twin/me/evidence", headers=student).json()["items"]
    r = client.post(f"/api/v1/offline-packs/{p['id']}/sync", headers=student,
                    json={"completed_lesson_ids": [lesson, "not-a-real-lesson"]})
    assert r.status_code == 200
    assert r.json()["lessons_accepted"] == 1 and r.json()["verified_evidence_created"] == 0
    assert client.get("/api/v1/skill-twin/me/evidence", headers=student).json()["items"] == before
    assert "No skill evidence" in r.json()["message"]


def test_offline_pack_requires_enrolment_and_ownership(client, student):
    c = _course(client, student)
    p = client.post("/api/v1/offline-packs", headers=student, json={"course_id": c["id"]}).json()
    other = client.post("/api/v1/auth/login", json={
        "email": "demo.student2@capacityconnect.dev", "password": "Demo@Student234"})
    h2 = {"Authorization": f"Bearer {other.json()['access_token']}"}
    assert client.get(f"/api/v1/offline-packs/{p['id']}/download", headers=h2).status_code == 404
    frontend = next(x for x in client.get("/api/v1/courses", headers=student).json()["items"]
                    if "Frontend" in x["title"])
    assert client.post("/api/v1/offline-packs", headers=h2, json={"course_id": frontend["id"]}).status_code == 403
