"""Read-only What-If simulator. No verified record is ever written by this module."""
from __future__ import annotations

from typing import Any

from app.engines.readiness import calculate_readiness

DISCLAIMER = (
    "Projection only, not a guaranteed learning gain. Based on declared course-to-skill mapping assumptions "
    "and current eligible verified scores. No verified evidence, score history or Skill Twin record is modified."
)


def _gain(current: float, declared_gain: float, confidence: float) -> float:
    return max(0.0, declared_gain) * max(0.0, min(1.0, confidence)) * (1.0 - min(100.0, max(0.0, current)) / 100.0)


def simulate(
    current_skills: dict[str, dict[str, Any]],
    requirements: list[dict[str, Any]],
    mappings: list[dict[str, Any]],
    selections: list[dict[str, Any]],
    role_title: str = "target role",
) -> dict[str, Any]:
    """current_skills: skill_id -> {verified_score, eligible, evidence_count, skill_name}."""
    selected_courses = {s.get("course_id") for s in selections if s.get("course_id")}
    applied: dict[str, list[dict[str, Any]]] = {}
    for m in mappings:
        if m["course_id"] in selected_courses:
            applied.setdefault(m["skill_id"], []).append(m)

    projected: dict[str, dict[str, Any]] = {k: dict(v) for k, v in current_skills.items()}
    skill_rows: list[dict[str, Any]] = []
    assumptions: list[dict[str, Any]] = []
    for sid, maps in applied.items():
        row = projected.setdefault(sid, {"verified_score": 0.0, "eligible": False, "evidence_count": 0, "skill_name": sid})
        current = float(row.get("verified_score", 0) or 0)
        total = 0.0
        for m in maps:
            g = _gain(current + total, float(m["projected_gain"]), float(m["confidence"]))
            total += g
            assumptions.append({
                "skill_id": sid,
                "skill_name": row.get("skill_name", sid),
                "course_id": m["course_id"],
                "course_title": m.get("course_title", ""),
                "declared_gain": m["projected_gain"],
                "confidence": m["confidence"],
                "applied_gain": round(g, 2),
                "formula": "gain = declared_gain × confidence × (1 − current/100)",
            })
        new_score = round(min(100.0, current + total), 1)
        row["verified_score"] = new_score
        # projection is deliberately NOT marked eligible; readiness uses the score fields directly below.
        projected[sid] = row
        skill_rows.append({
            "skill_id": sid,
            "skill_name": row.get("skill_name", sid),
            "current_score": round(current, 1),
            "projected_score": new_score,
            "projected_delta": round(new_score - current, 1),
            "evidence_created": 0,
        })

    # Readiness projections use projected numeric scores but keep eligibility flags from real evidence.
    baseline_scores = {sid: dict(r) for sid, r in current_skills.items()}
    for sid, r in baseline_scores.items():
        r["eligible"] = bool(r.get("eligible", False))
    for sid, r in projected.items():
        r["eligible"] = bool(current_skills.get(sid, {}).get("eligible", False))
    baseline = calculate_readiness(requirements, baseline_scores, role_title)
    future = calculate_readiness(requirements, projected, role_title)
    return {
        "baseline_readiness": baseline["readiness_percentage"],
        "projected_readiness": future["readiness_percentage"],
        "readiness_delta": round(future["readiness_percentage"] - baseline["readiness_percentage"], 1),
        "current": baseline["breakdown"],
        "projected": future["breakdown"],
        "skill_projections": skill_rows,
        "assumptions": assumptions,
        "disclaimer": DISCLAIMER,
        "persisted": False,
        "evidence_created": 0,
    }
