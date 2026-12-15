"""Evidence-based achievements. Passive activity never earns a competency badge."""
from __future__ import annotations

from typing import Any

BADGE_RULES = [
    {"code": "first_evidence", "name": "First Verified Skill", "description": "First verified evidence item recorded."},
    {"code": "three_skills", "name": "Competency Builder", "description": "Three distinct verified competencies."},
    {"code": "high_mastery", "name": "Mastery Milestone", "description": "A verified competency score of 80 or higher."},
    {"code": "five_evidence", "name": "Evidence Collector", "description": "Five verified evidence items."},
    {"code": "seven_day_streak", "name": "Consistent Learner", "description": "Seven days with verified learning outcomes."},
]


def earned_badge_codes(stats: dict[str, Any]) -> list[str]:
    codes = []
    if int(stats.get("evidence_count", 0)) >= 1:
        codes.append("first_evidence")
    if int(stats.get("verified_skill_count", 0)) >= 3:
        codes.append("three_skills")
    if float(stats.get("max_score", 0)) >= 80:
        codes.append("high_mastery")
    if int(stats.get("evidence_count", 0)) >= 5:
        codes.append("five_evidence")
    if int(stats.get("current_streak", 0)) >= 7:
        codes.append("seven_day_streak")
    return codes


def update_streak(qualified_days: list[str], today: str) -> dict[str, Any]:
    """Only days with verified outcomes qualify; duplicates cannot inflate a streak."""
    days = sorted(set(qualified_days))
    if today not in days:
        return {"current_streak": 0, "longest_streak": _longest(days), "qualified_days": days}
    from datetime import date
    count = 1
    cursor = date.fromisoformat(today)
    seen = set(days)
    while True:
        from datetime import timedelta
        cursor = cursor - timedelta(days=1)
        if cursor.isoformat() in seen:
            count += 1
        else:
            break
    return {"current_streak": count, "longest_streak": max(_longest(days), count), "qualified_days": days}


def _longest(days: list[str]) -> int:
    from datetime import date, timedelta
    if not days:
        return 0
    best = run = 1
    parsed = [date.fromisoformat(d) for d in days]
    for a, b in zip(parsed, parsed[1:]):
        run = run + 1 if (b - a) == timedelta(days=1) else 1
        best = max(best, run)
    return best
