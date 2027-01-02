"""Evidence-based verified competency scoring. Pure functions only."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

EVIDENCE_CONFIDENCE: dict[str, float] = {
    "rubric_evaluation": 1.00,
    "project": 0.90,
    "assessment": 0.80,
    "adaptive_quiz": 0.80,
    "manual": 0.70,
}
DEFAULT_CONFIDENCE = 0.70
FORMULA = "weighted mean of normalised eligible evidence: Σ(100×score/max × confidence × recency) / Σ(confidence × recency)"


def _aware(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def recency_weight(verified_at: datetime | None, now: datetime | None = None) -> float:
    """Transparent, monotone age factor. Freshness never reduces mastery by itself."""
    now = _aware(now) or datetime.now(timezone.utc)
    when = _aware(verified_at) or now
    days = max(0, (now - when).days)
    if days <= 180:
        return 1.00
    if days <= 365:
        return 0.90
    return 0.80


def level_for(score: float) -> str:
    if score >= 80:
        return "Advanced"
    if score >= 60:
        return "Proficient"
    if score >= 40:
        return "Developing"
    return "Foundation"


def compute_verified_score(evidence: list[dict[str, Any]], now: datetime | None = None) -> dict[str, Any]:
    """Eligible evidence only. No evidence => eligible=False (never a verified zero)."""
    now = _aware(now) or datetime.now(timezone.utc)
    contributions: list[dict[str, Any]] = []
    weighted_sum = 0.0
    weight_total = 0.0
    latest: datetime | None = None
    for row in evidence:
        if row.get("status", "verified") != "verified":
            continue
        max_score = float(row.get("max_score") or 100) or 100.0
        score = float(row.get("score") or 0)
        normalized = max(0.0, min(100.0, 100.0 * score / max_score))
        confidence = EVIDENCE_CONFIDENCE.get(str(row.get("source_type", "")), DEFAULT_CONFIDENCE)
        verified_at = _aware(row.get("verified_at"))
        recency = recency_weight(verified_at, now)
        weight = confidence * recency
        weighted_sum += normalized * weight
        weight_total += weight
        contributions.append({
            "evidence_id": row.get("id"),
            "source_type": row.get("source_type"),
            "score": score,
            "max_score": max_score,
            "normalized": round(normalized, 2),
            "confidence": confidence,
            "recency": recency,
            "weight": round(weight, 4),
            "verified_at": verified_at.isoformat() if verified_at else None,
        })
        if verified_at and (latest is None or verified_at > latest):
            latest = verified_at
    verified = round(weighted_sum / weight_total, 1) if weight_total else 0.0
    return {
        "verified_score": verified,
        "evidence_count": len(contributions),
        "eligible": bool(contributions),
        "level": level_for(verified) if contributions else "No verified evidence",
        "last_verified_at": latest,
        "computation": {
            "formula": FORMULA,
            "confidence_map": EVIDENCE_CONFIDENCE,
            "contributions": contributions,
            "weighted_sum": round(weighted_sum, 3),
            "weight_total": round(weight_total, 3),
        },
    }
