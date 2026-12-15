from __future__ import annotations

from tests.conftest import project_submission


def test_draft_creates_no_evidence_final_creates_verified_evidence(client, student, trainer):
    twin_before = client.get("/api/v1/skill-twin/me", headers=student).json()
    sub, rubric, scores = project_submission(client, student, trainer)
    draft = client.post(f"/api/v1/submissions/{sub['id']}/evaluate", headers=trainer,
                        json={"status": "draft", "scores": scores, "feedback": "work in progress"})
    assert draft.status_code == 200 and draft.json()["evidence_created"] == 0
    assert client.get("/api/v1/skill-twin/me", headers=student).json()["summary"]["total_evidence"] == \
           twin_before["summary"]["total_evidence"]
    final = client.post(f"/api/v1/submissions/{sub['id']}/evaluate", headers=trainer,
                        json={"status": "final", "scores": scores, "feedback": "approved"})
    assert final.status_code == 200
    assert final.json()["final_score"] == 90.0
    assert final.json()["evidence_created"] >= 3
    twin_after = client.get("/api/v1/skill-twin/me", headers=student).json()
    assert twin_after["summary"]["total_evidence"] > twin_before["summary"]["total_evidence"]
    ev = client.get("/api/v1/skill-twin/me/evidence", headers=student).json()["items"]
    assert any(e["source_type"] == "rubric_evaluation" for e in ev)


def test_rubric_score_formula_and_validation(client, student, trainer):
    sub, rubric, scores = project_submission(client, student, trainer)
    assert len(rubric["criteria"]) == 5
    for c in rubric["criteria"]:
        assert c["max_score"] == 20 and c["skill_id"]
    too_high = [dict(s, score=999) for s in scores]
    r = client.post(f"/api/v1/submissions/{sub['id']}/evaluate", headers=trainer,
                   json={"status": "final", "scores": too_high, "feedback": ""})
    assert r.status_code == 422
    incomplete = client.post(f"/api/v1/submissions/{sub['id']}/evaluate", headers=trainer,
                             json={"status": "final", "scores": scores[:2], "feedback": ""})
    assert incomplete.status_code == 422


def test_regrading_does_not_duplicate_evidence(client, student, trainer):
    sub, rubric, scores = project_submission(client, student, trainer)
    client.post(f"/api/v1/submissions/{sub['id']}/evaluate", headers=trainer,
                json={"status": "final", "scores": scores, "feedback": "v1"})
    first = client.get("/api/v1/skill-twin/me/evidence", headers=student).json()["items"]
    lower = [dict(s, score=s["score"] / 2) for s in scores]
    r = client.post(f"/api/v1/submissions/{sub['id']}/evaluate", headers=trainer,
                    json={"status": "final", "scores": lower, "feedback": "v2"})
    assert r.status_code == 200 and r.json()["final_score"] == 45.0
    second = client.get("/api/v1/skill-twin/me/evidence", headers=student).json()["items"]
    assert len([e for e in second if e["source_type"] == "rubric_evaluation"]) == \
           len([e for e in first if e["source_type"] == "rubric_evaluation"])
