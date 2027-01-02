"""Guardrails: no fabricated predictions, deterministic engines, verified-only scoring."""
from __future__ import annotations

from app.engines.scoring import compute_verified_score
from app.engines.simulation import simulate


def test_no_evidence_is_not_verified_competency():
    r = compute_verified_score([])
    assert r["eligible"] is False and r["verified_score"] == 0 and r["evidence_count"] == 0


def test_scoring_is_deterministic_and_explains_contributions():
    rows = [{"id": "1", "score": 80, "max_score": 100, "source_type": "assessment",
             "status": "verified", "verified_at": None},
            {"id": "2", "score": 18, "max_score": 20, "source_type": "rubric_evaluation",
             "status": "verified", "verified_at": None}]
    a, b = compute_verified_score(rows), compute_verified_score(rows)
    assert a == b and a["evidence_count"] == 2
    assert a["computation"]["contributions"] and a["computation"]["formula"]
    assert a["verified_score"] > 80


def test_draft_evidence_does_not_count():
    rows = [{"id": "1", "score": 100, "max_score": 100, "source_type": "assessment",
             "status": "draft"}]
    assert compute_verified_score(rows)["eligible"] is False


def test_simulation_is_pure_and_does_not_claim_guarantee():
    current = {"s": {"verified_score": 50, "eligible": True, "evidence_count": 1, "skill_name": "S"}}
    reqs = [{"skill_id": "s", "skill_name": "S", "required_score": 80, "weight": 1}]
    maps = [{"course_id": "c", "course_title": "C", "skill_id": "s", "projected_gain": 20, "confidence": 0.5}]
    r = simulate(current, reqs, maps, [{"course_id": "c"}])
    assert r["persisted"] is False and r["evidence_created"] == 0
    assert "not a guaranteed" in r["disclaimer"].lower()
    assert current["s"]["verified_score"] == 50  # input not mutated
