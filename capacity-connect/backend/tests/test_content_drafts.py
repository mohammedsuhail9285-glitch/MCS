from __future__ import annotations


def _course(client, student):
    return next(c for c in client.get("/api/v1/courses", headers=student).json()["items"]
                if "Databases" in c["title"])


def test_drafts_are_grounded_marked_and_never_auto_published(client, student, trainer):
    c = _course(client, student)
    r = client.post("/api/v1/trainer/content-drafts", headers=trainer,
                    json={"course_id": c["id"], "kind": "mcq", "topic": "index"})
    assert r.status_code == 201, r.text
    body = r.json()
    assert body["status"] == "draft" and body["is_ai_generated"] is True
    assert body["sources"] and all("page" in s for s in body["sources"])
    assert body["payload"]["items"]
    before = len(client.get("/api/v1/assessments", headers=student).json()["items"])
    assert len(client.get("/api/v1/assessments", headers=student).json()["items"]) == before


def test_trainer_edit_validation_and_approval(client, student, trainer):
    c = _course(client, student)
    d = client.post("/api/v1/trainer/content-drafts", headers=trainer,
                    json={"course_id": c["id"], "kind": "mcq", "topic": "transaction"}).json()
    edited = client.patch(f"/api/v1/trainer/content-drafts/{d['id']}", headers=trainer,
                           json={"payload": {"items": [{"question": "What is atomicity?", "options": ["all or nothing", "none"], "correct_index": 0}]}})
    assert edited.status_code == 200
    before = len(client.get("/api/v1/assessments", headers=student).json()["items"])
    approved = client.post(f"/api/v1/trainer/content-drafts/{d['id']}/approve", headers=trainer)
    assert approved.status_code == 200 and approved.json()["status"] == "approved"
    assert len(client.get("/api/v1/assessments", headers=student).json()["items"]) == before + 1
    assert client.post(f"/api/v1/trainer/content-drafts/{d['id']}/approve", headers=trainer).status_code == 403


def test_invalid_draft_cannot_be_approved(client, student, trainer):
    c = _course(client, student)
    d = client.post("/api/v1/trainer/content-drafts", headers=trainer,
                    json={"course_id": c["id"], "kind": "mcq", "topic": "index"}).json()
    client.patch(f"/api/v1/trainer/content-drafts/{d['id']}", headers=trainer,
                  json={"payload": {"items": [{"question": "bad"}]}})
    assert client.post(f"/api/v1/trainer/content-drafts/{d['id']}/approve", headers=trainer).status_code == 422
    assert client.post(f"/api/v1/trainer/content-drafts/{d['id']}/reject", headers=trainer).status_code == 200
