"""Early-intervention signals from observable learning data only (no personal judgments)."""
from __future__ import annotations

from typing import Any


def detect_flags(data: dict[str, Any]) -> list[dict[str, Any]]:
    flags: list[dict[str, Any]] = []
    for sid, fails in data.get("repeated_failures", {}).items():
        if fails >= 2:
            flags.append({
                "signal": "repeated_assessment_failures", "detail": f"{fails} unsuccessful attempts recorded for skill {sid}.",
                "recommendation": "Offer a short prerequisite refresher and one low-stakes reassessment.",
            })
    for sid, delta in data.get("declining_scores", {}).items():
        if delta <= -15:
            flags.append({
                "signal": "declining_scores", "detail": f"Verified score changed by {delta:g} points for skill {sid}.",
                "recommendation": "Review recent evidence with the learner and schedule a targeted practice task.",
            })
    if data.get("inactive_days", 0) >= 14:
        flags.append({
            "signal": "long_inactivity", "detail": f"No learning activity for {data['inactive_days']} days.",
            "recommendation": "Send a course-resume notification with the next unfinished lesson.",
        })
    for c in data.get("uncompleted_courses", []):
        flags.append({
            "signal": "uncompleted_tasks", "detail": f"Course '{c}' enrolled but not completed.",
            "recommendation": "Suggest a smaller milestone (one module) and a study pack for offline access.",
        })
    for sid in data.get("missed_milestones", []):
        flags.append({
            "signal": "missed_milestone", "detail": f"Milestone not reached for skill {sid}.",
            "recommendation": "Recommend a mapped practical assessment to produce verifiable evidence.",
        })
    return flags
