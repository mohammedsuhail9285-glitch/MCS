"""Skill freshness. Freshness is separate from mastery; no automatic score decay."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

DEFAULT_THRESHOLD_DAYS = 90
POLICY = "Freshness flag only; mastery is not decayed automatically"


def _aware(dt: datetime | None) -> datetime | None:
    if dt is not None and dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def compute_freshness(
    skill_id: str,
    last_verified_at: datetime | None,
    recommended_assessment_id: str | None = None,
    now: datetime | None = None,
    threshold_days: int = DEFAULT_THRESHOLD_DAYS,
) -> dict[str, Any]:
    now = _aware(now) or datetime.now(timezone.utc)
    when = _aware(last_verified_at)
    if when is None:
        return {
            "skill_id": skill_id, "last_verified_at": None, "days_since": None,
            "needs_refresh": False, "status": "no_verified_evidence", "policy": POLICY,
            "recommendation": "No verified evidence yet; complete an assessment to establish a verified score.",
            "recommended_assessment_id": recommended_assessment_id,
        }
    days = max(0, (now - when).days)
    needs = days >= threshold_days
    return {
        "skill_id": skill_id,
        "last_verified_at": when.isoformat(),
        "days_since": days,
        "needs_refresh": needs,
        "threshold_days": threshold_days,
        "status": "needs_refresh" if needs else "fresh",
        "policy": POLICY,
        "recommendation": (
            f"Last verified {days} days ago (≥{threshold_days}). Take a short reassessment; "
            "your verified score is unchanged until new evidence is recorded."
            if needs else f"Verified {days} days ago; evidence is fresh (threshold {threshold_days} days)."
        ),
        "recommended_assessment_id": recommended_assessment_id,
    }
