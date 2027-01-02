from __future__ import annotations


def test_admin_analytics_are_real_queries(client, admin):
    a = client.get("/api/v1/admin/analytics", headers=admin).json()
    assert a["total_students"] >= 5 and a["total_trainers"] >= 2
    assert a["active_courses"] >= 4 and a["enrollments"] >= 5
    assert a["verified_evidence_items"] >= 9
    assert sum(a["competency_distribution"].values()) >= 9
    assert a["source"].startswith("Live aggregate")


def test_admin_user_and_role_management(client, admin, student):
    users = client.get("/api/v1/admin/users", headers=admin).json()
    assert users["total"] >= 8
    u = users["items"][0]
    r = client.patch(f"/api/v1/admin/users/{u['id']}", headers=admin, json={"status": "suspended"})
    assert r.status_code == 200 and r.json()["status"] == "suspended"
    assert client.patch(f"/api/v1/admin/users/{u['id']}", headers=admin,
                        json={"roles": ["not-a-role"]}).status_code == 422
    logs = client.get("/api/v1/admin/audit-logs", headers=admin).json()
    assert any(x["action"] == "user_updated" for x in logs["items"])


def test_trainer_application_approval_grants_role(client, admin, student):
    app = client.post("/api/v1/trainer-applications", headers=student,
                      json={"qualifications": "MSc", "expertise": ["Python"]})
    assert app.status_code == 201
    listed = client.get("/api/v1/admin/trainer-applications", headers=admin).json()
    assert any(x["status"] == "pending" for x in listed["items"])
    approved = client.post(f"/api/v1/admin/trainer-applications/{app.json()['id']}/approve", headers=admin)
    assert approved.status_code == 200
    me = client.get("/api/v1/auth/me", headers=student)
    assert "trainer" in me.json()["roles"]


def test_admin_settings_competencies_and_ai_operations(client, admin):
    assert client.put("/api/v1/admin/settings", headers=admin,
                      json={"key": "freshness_policy", "value": {"threshold_days": 90}}).status_code == 200
    comp = client.post("/api/v1/admin/competencies", headers=admin,
                       json={"code": "NEW-SKILL", "name": "New Skill", "category": "Technical"})
    assert comp.status_code == 201
    assert client.post("/api/v1/admin/competencies", headers=admin,
                       json={"code": "NEW-SKILL", "name": "Duplicate", "category": "Technical"}).status_code == 409
    ops = client.get("/api/v1/admin/ai-operations", headers=admin).json()
    assert ops["items"] and any(o["kind"] == "document_index" for o in ops["items"])
