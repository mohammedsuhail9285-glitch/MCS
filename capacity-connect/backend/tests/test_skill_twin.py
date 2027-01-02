from __future__ import annotations


def test_skill_twin_uses_real_evidence(client, student):
    twin = client.get("/api/v1/skill-twin/me", headers=student).json()
    assert twin["verified_only"] is True
    assert twin["summary"]["verified_competencies"] >= 4
    assert twin["summary"]["total_evidence"] >= 4
    assert all("verified_score" in s and "evidence_count" in s and "freshness" in s for s in twin["skills"])
    assert "weighted mean" in twin["scoring_formula"]
    py = next(s for s in twin["skills"] if s["skill_name"] == "Python")
    assert py["verified_score"] == 62.0 and py["evidence_count"] == 1


def test_radar_history_and_evidence_timeline(client, student):
    radar = client.get("/api/v1/skill-twin/me/radar", headers=student).json()
    assert radar["axes"] and all("current" in x and "target" in x for x in radar["axes"])
    hist = client.get("/api/v1/skill-twin/me/history", headers=student).json()
    assert hist["items"] and all("score" in x and "recorded_at" in x for x in hist["items"])
    ev = client.get("/api/v1/skill-twin/me/evidence", headers=student).json()
    assert ev["items"] and all("verified_at" in x and "source_type" in x for x in ev["items"])


def test_evidence_updates_verified_score(client, student, trainer):
    from tests.conftest import project_submission
    before = client.get("/api/v1/skill-twin/me", headers=student).json()
    py_before = next(s for s in before["skills"] if s["skill_name"] == "Python")["verified_score"]
    sub, rubric, scores = project_submission(client, student, trainer)
    client.post(f"/api/v1/submissions/{sub['id']}/evaluate", headers=trainer,
                json={"status": "final", "scores": scores, "feedback": "good"})
    after = client.get("/api/v1/skill-twin/me", headers=student).json()
    py_after = next(s for s in after["skills"] if s["skill_name"] == "Python")["verified_score"]
    assert py_after > py_before
    assert after["summary"]["total_evidence"] > before["summary"]["total_evidence"]
    assert after["readiness_percentage"] >= before["readiness_percentage"]
