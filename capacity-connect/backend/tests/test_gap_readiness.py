from __future__ import annotations

from app.engines.readiness import calculate_readiness


def test_brief_worked_example_is_mathematically_exact():
    requirements = [
        {"skill_id": "py", "skill_name": "Python", "required_score": 80, "weight": 1},
        {"skill_id": "db", "skill_name": "Database", "required_score": 70, "weight": 1},
        {"skill_id": "ps", "skill_name": "Problem Solving", "required_score": 90, "weight": 1},
    ]
    skills = {
        "py": {"verified_score": 60, "eligible": True, "evidence_count": 1},
        "db": {"verified_score": 70, "eligible": True, "evidence_count": 1},
        "ps": {"verified_score": 45, "eligible": True, "evidence_count": 1},
    }
    result = calculate_readiness(requirements, skills, "Example role")
    assert result["readiness_percentage"] == 75.0
    assert result["breakdown"][0]["attainment"] == 0.75
    assert result["breakdown"][1]["attainment"] == 1.0
    assert result["breakdown"][2]["attainment"] == 0.5


def test_missing_evidence_is_not_verified_competency():
    reqs = [{"skill_id": "a", "skill_name": "A", "required_score": 80, "weight": 2},
            {"skill_id": "b", "skill_name": "B", "required_score": 50, "weight": 1}]
    skills = {"a": {"verified_score": 100, "eligible": False, "evidence_count": 0},
              "b": {"verified_score": 50, "eligible": True, "evidence_count": 1}}
    r = calculate_readiness(reqs, skills)
    assert r["readiness_percentage"] == 33.3
    assert "A" in r["missing_skills"] and "B" in r["strong_skills"]


def test_gap_explanations_and_priorities(client, student):
    gaps = client.get("/api/v1/skill-gap/me", headers=student).json()
    assert gaps["gaps"]
    for g in gaps["gaps"]:
        assert g["explanation"] and g["recommended_improvement"] and g["priority"] >= 0
        assert g["current_score"] <= g["target_score"] or g["status"] == "met"
    assert client.post("/api/v1/skill-gap/analyze", headers=student).status_code == 200


def test_target_role_selection_and_admin_requirement_change(client, student, admin):
    roles = client.get("/api/v1/job-roles", headers=student).json()["items"]
    assert len(roles) >= 6
    be = next(r for r in roles if r["title"] == "Backend Engineer")
    assert {r["skill_name"] for r in be["requirements"]} >= {"Python", "Databases & SQL", "Problem Solving"}
    r = client.put("/api/v1/students/me/target-role", headers=student,
                   json={"job_role_id": be["id"]})
    assert r.status_code == 200 and r.json()["readiness"]["readiness_percentage"] >= 0
    ready = client.get("/api/v1/students/me/role-readiness", headers=student).json()
    assert ready["selected"] and "last_calculated_at" in ready and ready["verified_only"]
    assert "weight_i" in ready["formula"] and "100" in ready["formula"]
    skills = client.get("/api/v1/skills", headers=admin).json()["items"]
    py = next(s for s in skills if s["name"] == "Python")
    new_reqs = [{"skill_id": py["id"], "required_score": 95, "weight": 2}]
    changed = client.put(f"/api/v1/job-roles/{be['id']}/requirements", headers=admin, json=new_reqs)
    assert changed.status_code == 200
    recalculated = client.get("/api/v1/students/me/role-readiness", headers=student).json()
    assert recalculated["readiness_percentage"] < ready["readiness_percentage"] or ready["readiness_percentage"] == 0
