"""Explainable trainer matching."""
from __future__ import annotations

from typing import Any

WEIGHTS = {"expertise": 0.4, "availability": 0.2, "capacity": 0.2, "specialisation": 0.2}
AVAILABILITY_SCORE = {"available": 100.0, "limited": 50.0, "unavailable": 0.0}


def score_trainers(gap_skill_ids: list[str], trainers: list[dict[str, Any]], course_id: str | None = None) -> list[dict[str, Any]]:
    results = []
    for t in trainers:
        if not t.get("is_approved", False):
            continue
        expertise_levels = [float(t.get("expertise", {}).get(s, 0)) for s in gap_skill_ids]
        expertise = sum(expertise_levels) / len(expertise_levels) if expertise_levels else 0.0
        availability = AVAILABILITY_SCORE.get(t.get("availability", "available"), 0.0)
        capacity = min(100.0, 100.0 * float(t.get("capacity", 0)) / max(1.0, float(t.get("max_capacity", 10))))
        specialisation = 100.0 if course_id and course_id in t.get("course_ids", []) else 40.0
        parts = {
            "expertise": round(WEIGHTS["expertise"] * expertise, 2),
            "availability": round(WEIGHTS["availability"] * availability, 2),
            "capacity": round(WEIGHTS["capacity"] * capacity, 2),
            "specialisation": round(WEIGHTS["specialisation"] * specialisation, 2),
        }
        total = round(sum(parts.values()), 2)
        results.append({
            "trainer_id": t["id"], "trainer_name": t.get("name", ""), "score": total, "breakdown": parts,
            "explanation": (
                f"{t.get('name', 'Trainer')}: expertise {expertise:.0f}/100 for your gap skills "
                f"(40%), availability {availability:.0f} (20%), remaining capacity {capacity:.0f} (20%), "
                f"course specialisation {specialisation:.0f} (20%) → match {total:.1f}."
            ),
        })
    return sorted(results, key=lambda r: -r["score"])
