from __future__ import annotations


def test_student_cannot_use_trainer_or_admin_routes(client, student):
    assert client.post("/api/v1/courses", headers=student, json={
        "code": "X1", "title": "Unauthorised"}).status_code == 403
    assert client.get("/api/v1/admin/analytics", headers=student).status_code == 403
    assert client.get("/api/v1/admin/audit-logs", headers=student).status_code == 403
    assert client.get("/api/v1/trainer/dashboard", headers=student).status_code == 403
    assert client.post("/api/v1/job-roles", headers=student, json={"title": "Hacker"}).status_code == 403


def test_trainer_cannot_use_admin_routes(client, trainer):
    assert client.get("/api/v1/admin/analytics", headers=trainer).status_code == 403
    assert client.get("/api/v1/admin/ai-operations", headers=trainer).status_code == 403


def test_student_cannot_read_another_students_attempt(client, student, trainer):
    a = client.get("/api/v1/assessments", headers=student).json()["items"][0]
    att = client.post(f"/api/v1/assessments/{a['id']}/attempts", headers=student).json()
    other = client.post("/api/v1/auth/login", json={
        "email": "demo.student2@capacityconnect.dev", "password": "Demo@Student234"})
    h2 = {"Authorization": f"Bearer {other.json()['access_token']}"}
    assert client.get(f"/api/v1/attempts/{att['id']}", headers=h2).status_code == 403


def test_answer_keys_are_never_sent_to_students(client, student, trainer):
    a = client.get("/api/v1/assessments", headers=student).json()["items"][0]
    pub = client.get(f"/api/v1/assessments/{a['id']}", headers=student).json()
    priv = client.get(f"/api/v1/assessments/{a['id']}", headers=trainer).json()
    assert all("is_correct" not in o for q in pub["questions"] for o in q["options"])
    assert all("is_correct" in o for q in priv["questions"] for o in q["options"] if q["options"])


def test_course_document_access_requires_enrolment(client, student, trainer, admin):
    courses = client.get("/api/v1/courses", headers=student).json()["items"]
    db_course = next(c for c in courses if "Databases" in c["title"])
    docs = client.get(f"/api/v1/courses/{db_course['id']}/documents", headers=student)
    assert docs.status_code == 200  # demo student is enrolled
    r = client.post(f"/api/v1/courses/{db_course['id']}/documents", headers=student,
                   data={"title": "illegal"}, files={"file": ("x.txt", b"x", "text/plain")})
    assert r.status_code == 403
    # A student not enrolled in a course cannot read its documents.
    other = client.post("/api/v1/auth/login", json={
        "email": "demo.student2@capacityconnect.dev", "password": "Demo@Student234"})
    h2 = {"Authorization": f"Bearer {other.json()['access_token']}"}
    frontend_course = next(c for c in courses if "Frontend" in c["title"])
    assert client.get(f"/api/v1/courses/{frontend_course['id']}/documents", headers=h2).status_code == 403


def test_trainer_cannot_evaluate_another_trainers_submission(client, student, trainer):
    from tests.conftest import project_submission
    other = client.post("/api/v1/auth/login", json={
        "email": "demo.trainer2@capacityconnect.dev", "password": "Demo@Trainer456"})
    h2 = {"Authorization": f"Bearer {other.json()['access_token']}"}
    sub, rubric, scores = project_submission(client, student, trainer)
    r = client.post(f"/api/v1/submissions/{sub['id']}/evaluate", headers=h2,
                    json={"status": "final", "scores": scores, "feedback": "x"})
    assert r.status_code == 403
