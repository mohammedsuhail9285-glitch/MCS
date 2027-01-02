"""Explainable skill gap analysis."""
from __future__ import annotations

from typing import Any


def analyze_gaps(requirements: list[dict[str, Any]], user_skills: dict[str, dict[str, Any]]) -> list[dict[str, Any]]:
    """requirements: skill_id, skill_name, required_score, weight. user_skills keyed by skill_id."""
    gaps: list[dict[str, Any]] = []
    for req in requirements:
        sid = req["skill_id"]
        current_row = user_skills.get(sid, {})
        current = float(current_row.get("verified_score", 0) or 0)
        count = int(current_row.get("evidence_count", 0) or 0)
        eligible = bool(current_row.get("eligible", count > 0 and current > 0))
        target = float(req.get("required_score", 70))
        weight = float(req.get("weight", 1))
        gap = round(max(0.0, target - (current if eligible else 0.0)), 1)
        if not eligible:
            explanation = (
                f"No verified evidence for {req.get('skill_name', sid)}. The {req.get('role_title', 'target role')} "
                f"requires {target:g}; missing evidence is not treated as verified competency."
            )
            status = "no_verified_evidence"
        elif gap == 0:
            explanation = (
                f"{req.get('skill_name', sid)} meets the target ({current:g} ≥ {target:g}) with {count} "
                "verified evidence item(s)."
            )
            status = "met"
        else:
            explanation = (
                f"Verified {current:g} vs required {target:g} → gap {gap:g} points "
                f"({count} evidence item(s), requirement weight {weight:g})."
            )
            status = "gap"
        priority = round((gap if eligible else target) * weight / 100.0, 3)
        gaps.append({
            "skill_id": sid,
            "skill_name": req.get("skill_name", sid),
            "current_score": current if eligible else 0.0,
            "target_score": target,
            "gap": gap,
            "weight": weight,
            "priority": priority,
            "status": status,
            "evidence_count": count,
            "eligible": eligible,
            "explanation": explanation,
            "recommended_improvement": (
                "Complete mapped course work and a verified practical assessment for this skill."
                if status != "met" else "Maintain mastery; reassess within 90 days to keep evidence fresh."
            ),
        })
    return sorted(gaps, key=lambda g: (-g["priority"], g["skill_name"]))
