from __future__ import annotations

from app.engines.intervention import detect_flags
from app.engines.matching import score_trainers


def test_matching_is_explainable_and_respects_approval():
    trainers = [
        {"id": "a", "name": "A", "is_approved": True, "availability": "available", "capacity": 10,
         "max_capacity": 10, "expertise": {"s1": 90}, "course_ids": ["c1"]},
        {"id": "b", "name": "B", "is_approved": False, "availability": "available", "capacity": 10,
         "max_capacity": 10, "expertise": {"s1": 100}, "course_ids": ["c1"]},
    ]
    matches = score_trainers(["s1"], trainers, "c1")
    assert len(matches) == 1 and matches[0]["trainer_id"] == "a"
    assert "explanation" in matches[0] and matches[0]["breakdown"]


def test_intervention_signals_are_observable_only():
    flags = detect_flags({"repeated_failures": {"s1": 3}, "declining_scores": {"s1": -20},
                          "inactive_days": 20, "uncompleted_courses": ["Course X"],
                          "missed_milestones": []})
    assert len(flags) >= 4
    for f in flags:
        assert f["recommendation"] and f["detail"]
        assert not any(w in f["detail"].lower() for w in ("lazy", "unmotivated", "intelligence"))


def test_trainer_matching_and_intervention_endpoints(client, student, trainer):
    req = client.post("/api/v1/trainer/matching/requests", headers=student, json={})
    assert req.status_code == 201
    m = client.get(f"/api/v1/trainer/matching/requests/{req.json()['id']}", headers=trainer)
    assert m.status_code == 200 and m.json()["matches"]
    assert "explanation" in m.json()["matches"][0]
    i = client.get("/api/v1/trainer/interventions", headers=trainer, params={"refresh": "true"})
    assert i.status_code == 200 and "no personal" in i.json()["note"].lower()
