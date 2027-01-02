from __future__ import annotations

from app.engines.gamification import earned_badge_codes, update_streak


def test_badges_require_verified_outcomes():
    assert "first_evidence" not in earned_badge_codes({"evidence_count": 0, "verified_skill_count": 0,
                                                       "max_score": 0, "current_streak": 0})
    assert "first_evidence" in earned_badge_codes({"evidence_count": 1, "verified_skill_count": 1,
                                                   "max_score": 50, "current_streak": 0})
    assert "high_mastery" in earned_badge_codes({"evidence_count": 2, "verified_skill_count": 1,
                                                  "max_score": 85, "current_streak": 0})


def test_streak_cannot_be_farmed_by_duplicate_days():
    s = update_streak(["2026-01-01", "2026-01-01", "2026-01-02", "2026-01-03"], "2026-01-03")
    assert s["current_streak"] == 3 and s["longest_streak"] == 3
    assert len(s["qualified_days"]) == 3


def test_gamification_endpoint_and_anti_farming(client, student, trainer):
    from tests.conftest import project_submission
    g = client.get("/api/v1/gamification/me", headers=student).json()
    assert g["badges"] and "verified evidence" in g["policy"]
    codes = [b["code"] for b in g["badges"]]
    sub, rubric, scores = project_submission(client, student, trainer)
    client.post(f"/api/v1/submissions/{sub['id']}/evaluate", headers=trainer,
                json={"status": "final", "scores": scores, "feedback": "ok"})
    client.post(f"/api/v1/submissions/{sub['id']}/evaluate", headers=trainer,
                json={"status": "final", "scores": scores, "feedback": "again"})
    after = client.get("/api/v1/gamification/me/badges", headers=student).json()
    assert len({b["code"] for b in after["items"]}) == len(after["items"])
