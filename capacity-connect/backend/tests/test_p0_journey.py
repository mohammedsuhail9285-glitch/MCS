"""The full P0 acceptance journey over HTTP with persistent database records."""
from __future__ import annotations

from tests.conftest import project_submission


def test_complete_p0_exit_journey(client):
    # 1. Student demo login (real backend auth).
    login = client.post("/api/v1/auth/login", json={
        "email": "demo.student@capacityconnect.dev", "password": "Demo@Student123"})
    assert login.status_code == 200
    sh = {"Authorization": f"Bearer {login.json()['access_token']}"}
    student = {"Authorization": sh["Authorization"]}
    trainer_login = client.post("/api/v1/auth/login", json={
        "email": "demo.trainer@capacityconnect.dev", "password": "Demo@Trainer123"})
    th = {"Authorization": f"Bearer {trainer_login.json()['access_token']}"}

    # 2. Select target role.
    role = next(r for r in client.get("/api/v1/job-roles", headers=student).json()["items"]
                if r["title"] == "Backend Engineer")
    assert client.put("/api/v1/students/me/target-role", headers=student,
                      json={"job_role_id": role["id"]}).status_code == 200

    # 3–5. Take an assessment → Skill Twin with evidence → gaps.
    quiz = next(a for a in client.get("/api/v1/assessments", headers=student).json()["items"]
                if a["title"] == "Python Foundations Quiz")
    att = client.post(f"/api/v1/assessments/{quiz['id']}/attempts", headers=student).json()
    full = client.get(f"/api/v1/assessments/{quiz['id']}", headers=th).json()
    for q in full["questions"]:
        selected = [o["id"] for o in q["options"] if o["is_correct"]]
        text = "identify inputs and outputs before writing code" if "decomposing" in q["prompt"] else \
               ("tests protect existing behaviour during refactoring" if q["type"] == "short_answer" else "")
        assert client.post(f"/api/v1/attempts/{att['id']}/answer", headers=student,
                           json={"question_id": q["id"], "selected_option_ids": selected,
                                 "text_answer": text}).status_code == 200
    assert client.post(f"/api/v1/attempts/{att['id']}/submit", headers=student).status_code == 200
    twin = client.get("/api/v1/skill-twin/me", headers=student).json()
    assert twin["summary"]["verified_competencies"] >= 4 and twin["summary"]["total_evidence"] >= 5
    assert client.get("/api/v1/skill-gap/me", headers=student).json()["gaps"]

    # 6. Recommendations → enrol in a recommended course.
    recs = client.post("/api/v1/recommendations/refresh", headers=student).json()["items"]
    assert recs and all(r["explanation"] for r in recs)
    course_rec = next(r for r in recs if r.get("course_id"))
    assert client.post(f"/api/v1/courses/{course_rec['course_id']}/enroll",
                        headers=student).status_code in (200, 201)

    # 7–8. Practical submission + trainer rubric evaluation (draft → final).
    sub, rubric, scores = project_submission(client, student, th)
    draft = client.post(f"/api/v1/submissions/{sub['id']}/evaluate", headers=th,
                        json={"status": "draft", "scores": scores, "feedback": "draft"})
    assert draft.json()["evidence_created"] == 0
    final = client.post(f"/api/v1/submissions/{sub['id']}/evaluate", headers=th,
                        json={"status": "final", "scores": scores, "feedback": "final"})
    assert final.json()["evidence_created"] >= 3

    # 9–11. Evidence recorded → Skill Twin updated → Role Readiness recalculated.
    evidence = client.get("/api/v1/skill-twin/me/evidence", headers=student).json()["items"]
    assert any(e["source_type"] == "rubric_evaluation" for e in evidence)
    twin2 = client.get("/api/v1/skill-twin/me", headers=student).json()
    assert twin2["summary"]["total_evidence"] > twin["summary"]["total_evidence"]
    assert twin2["readiness_percentage"] >= twin["readiness_percentage"]
    readiness = client.get("/api/v1/students/me/role-readiness", headers=student).json()
    assert readiness["selected"] and readiness["verified_only"] and readiness["last_calculated_at"]
    assert any(b["eligible"] for b in readiness["breakdown"])
    history = client.get("/api/v1/skill-twin/me/history", headers=student).json()["items"]
    assert len(history) >= twin["summary"]["total_evidence"]

    # 12. What-If does not change verified records.
    cat = client.get("/api/v1/simulations/catalogue", headers=student).json()["items"]
    sim = client.post("/api/v1/simulations", headers=student,
                      json={"name": "P0 check", "selections": [{"course_id": cat[0]["course_id"]}]})
    assert sim.status_code == 201 and sim.json()["evidence_created"] == 0
    assert client.get("/api/v1/skill-twin/me", headers=student).json()["skills"] == twin2["skills"]

    # 13. Passport and public portfolio are backed by the same real data.
    assert client.get("/api/v1/skill-passport/me/pdf", headers=student).content.startswith(b"%PDF-")
    p = client.post("/api/v1/portfolios/me/publish", headers=student,
                    json={"display_name": "Aarav Kumar (Demo)", "consent": True}).json()
    public = client.get(f"/api/v1/public/portfolios/{p['slug']}").json()
    assert public["verified_skills"] and public["target_role_readiness"]
