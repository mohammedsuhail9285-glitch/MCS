from __future__ import annotations

from datetime import datetime, timedelta, timezone

from app.engines.freshness import compute_freshness


def test_90_day_threshold_and_no_automatic_decay():
    stale = compute_freshness("s", datetime.now(timezone.utc) - timedelta(days=128))
    fresh = compute_freshness("s", datetime.now(timezone.utc) - timedelta(days=10))
    assert stale["needs_refresh"] and stale["days_since"] == 128
    assert "not decayed" in stale["policy"]
    assert not fresh["needs_refresh"]
    assert compute_freshness("s", None)["status"] == "no_verified_evidence"


def test_freshness_endpoint_flags_stale_skill_without_changing_score(client, student):
    twin = client.get("/api/v1/skill-twin/me", headers=student).json()
    db = next(s for s in twin["skills"] if s["skill_name"] == "Databases & SQL")
    r = client.get("/api/v1/skills/me/freshness", headers=student).json()
    stale = next(x for x in r["items"] if x["skill_name"] == "Databases & SQL")
    assert stale["needs_refresh"] and stale["days_since"] >= 90
    assert "reassessment" in stale["recommendation"].lower()
    assert r["threshold_days"] == 90
    assert client.get("/api/v1/skill-twin/me", headers=student).json()["skills"] == twin["skills"]
    rr = client.post(f"/api/v1/skills/{stale['skill_id']}/reassess", headers=student)
    assert rr.status_code == 200 and rr.json()["message"]
