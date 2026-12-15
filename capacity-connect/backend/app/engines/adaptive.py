"""Rule-based adaptive difficulty (no ML claim, fully configurable)."""
from __future__ import annotations

from typing import Any

DEFAULT_RULES = {"increase_above": 80, "decrease_below": 60, "min_difficulty": 1, "max_difficulty": 5,
                 "max_questions": 10, "hints_on_decrease": True}


def next_difficulty(current: int, percentage: float, rules: dict[str, Any] | None = None) -> tuple[int, str, bool]:
    cfg = {**DEFAULT_RULES, **(rules or {})}
    lo, hi = int(cfg["min_difficulty"]), int(cfg["max_difficulty"])
    if percentage > float(cfg["increase_above"]):
        d = min(hi, current + 1)
        return d, "Score above 80%: difficulty increased" if d > current else "Already at maximum difficulty", False
    if percentage < float(cfg["decrease_below"]):
        d = max(lo, current - 1)
        return d, "Score below 60%: difficulty decreased; hint available", bool(cfg["hints_on_decrease"])
    return current, "Score between 60% and 80%: difficulty maintained", False


def choose_next_question(
    questions: list[dict[str, Any]],
    seen_ids: list[str],
    difficulty: int,
    covered_skill_ids: list[str],
    max_questions: int = 10,
    served: int = 0,
) -> dict[str, Any] | None:
    if served >= max_questions:
        return None
    pool = [q for q in questions if q["id"] not in set(seen_ids)]
    if not pool:
        return None
    # Prefer uncovered skills, then closest difficulty, then stable order.
    uncovered = [q for q in pool if q.get("skill_id") and q["skill_id"] not in set(covered_skill_ids)]
    candidate_pool = uncovered or pool
    candidate_pool.sort(key=lambda q: (abs(int(q["difficulty"]) - difficulty), int(q.get("order_index", 0)), q["id"]))
    return candidate_pool[0]


def public_question(q: dict[str, Any], with_hint: bool = False) -> dict[str, Any]:
    """Strip answer keys; students never receive is_correct or explanations."""
    out = {
        "id": q["id"], "prompt": q["prompt"], "type": q["type"],
        "difficulty": q["difficulty"], "points": q["points"], "skill_id": q.get("skill_id"),
        "options": [{"id": o["id"], "label": o["label"]} for o in q.get("options", [])],
    }
    if with_hint:
        out["hint"] = q.get("hint", "")
    return out
