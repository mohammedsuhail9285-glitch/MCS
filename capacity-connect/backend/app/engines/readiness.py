"""Target Role Readiness: transparent weighted attainment, verified scores only."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

FORMULA = "readiness = 100 × Σ(weight_i × min(verified_i / required_i, 1)) / Σ(weight_i)"


def calculate_readiness(
    requirements: list[dict[str, Any]],
    user_skills: dict[str, dict[str, Any]],
    role_title: str = "target role",
) -> dict[str, Any]:
    breakdown: list[dict[str, Any]] = []
    weighted = 0.0
    total_weight = 0.0
    for req in requirements:
        sid = req["skill_id"]
        required = float(req.get("required_score", 70))
        weight = float(req.get("weight", 1))
        row = user_skills.get(sid, {})
        verified = float(row.get("verified_score", 0) or 0)
        eligible = bool(row.get("eligible", False)) and int(row.get("evidence_count", 0) or 0) > 0 and verified > 0
        attainment = min(verified / required, 1.0) if eligible and required > 0 else 0.0
        weighted += weight * attainment
        total_weight += weight
        breakdown.append({
            "skill_id": sid,
            "skill_name": req.get("skill_name", sid),
            "required_score": required,
            "weight": weight,
            "verified_score": verified if eligible else 0.0,
            "evidence_count": int(row.get("evidence_count", 0) or 0),
            "eligible": eligible,
            "attainment": round(attainment, 4),
            "contribution": round(weight * attainment, 4),
            "explanation": (
                f"min({verified:g} / {required:g}, 1) = {attainment:.2f}; weight {weight:g} → {weight * attainment:.2f}"
                if eligible else "No eligible verified evidence; attainment = 0 (not treated as competency)."
            ),
        })
    readiness = round(100.0 * weighted / total_weight, 1) if total_weight else 0.0
    missing = [b["skill_name"] for b in breakdown if not b["eligible"]]
    strong = [b["skill_name"] for b in breakdown if b["attainment"] >= 1.0]
    priorities = sorted(
        [b for b in breakdown if b["attainment"] < 1.0],
        key=lambda b: (-(b["weight"] * (1 - b["attainment"])), b["skill_name"]),
    )
    return {
        "role_title": role_title,
        "readiness_percentage": readiness,
        "weighted_sum": round(weighted, 4),
        "sum_of_weights": round(total_weight, 4),
        "formula": FORMULA,
        "breakdown": breakdown,
        "missing_skills": missing,
        "strong_skills": strong,
        "priority_improvements": [
            {"skill_name": b["skill_name"], "skill_id": b["skill_id"],
             "impact": round(b["weight"] * (1 - b["attainment"]), 4),
             "explanation": b["explanation"]}
            for b in priorities
        ],
        "last_calculated_at": datetime.now(timezone.utc).isoformat(),
        "verified_only": True,
    }
