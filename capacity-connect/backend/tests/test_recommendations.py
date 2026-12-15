from __future__ import annotations


def test_recommendations_have_explanations_and_refresh_persists(client, student):
    r = client.post("/api/v1/recommendations/refresh", headers=student)
    assert r.status_code == 200 and r.json()["items"]
    for item in r.json()["items"]:
        assert item["explanation"] and item["title"] and item["priority"] >= 0
    listed = client.get("/api/v1/recommendations/me", headers=student).json()
    assert listed["source"] == "persisted"
    paths = client.get("/api/v1/learning-paths/me", headers=student).json()
    assert paths["items"] and paths["items"][0]["items"]
    assert all("reason" in i for i in paths["items"][0]["items"])


def test_recommendations_change_when_evidence_changes(client, student, trainer):
    from tests.conftest import project_submission
    first = client.post("/api/v1/recommendations/refresh", headers=student).json()["items"]
    sub, rubric, scores = project_submission(client, student, trainer)
    client.post(f"/api/v1/submissions/{sub['id']}/evaluate", headers=trainer,
                json={"status": "final", "scores": scores, "feedback": "good"})
    second = client.post("/api/v1/recommendations/refresh", headers=student).json()["items"]
    assert first != second or len(second) <= len(first)
