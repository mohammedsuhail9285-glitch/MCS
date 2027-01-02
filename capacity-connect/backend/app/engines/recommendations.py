"""Rule-based, explainable personalised recommendations."""
from __future__ import annotations

from typing import Any


def build_recommendations(
    gaps: list[dict[str, Any]],
    course_mappings: dict[str, list[dict[str, Any]]],
    assessments: list[dict[str, Any]],
    completed_course_ids: set[str],
    recent_course_ids: set[str],
    role_title: str = "your target role",
) -> list[dict[str, Any]]:
    """course_mappings: skill_id -> [{course_id, course_title, projected_gain, confidence, rationale}]."""
    out: list[dict[str, Any]] = []
    for gap in gaps:
        if gap["status"] == "met":
            continue
        sid = gap["skill_id"]
        candidates = [m for m in course_mappings.get(sid, []) if m["course_id"] not in completed_course_ids]
        candidates.sort(key=lambda m: (-m["confidence"], m["course_id"]))
        for m in candidates[:2]:
            repetition_penalty = 1.5 if m["course_id"] in recent_course_ids else 0.0
            priority = round(max(0.0, gap["priority"] + 0.2 * gap["weight"] - repetition_penalty), 3)
            out.append({
                "kind": "course",
                "title": m["course_title"],
                "skill_id": sid,
                "course_id": m["course_id"],
                "assessment_id": None,
                "priority": priority,
                "explanation": (
                    f"{role_title} requires {gap['target_score']:g} in {gap['skill_name']}; verified score is "
                    f"{gap['current_score']:g} ({gap['evidence_count']} evidence item(s)). "
                    f"'{m['course_title']}' declares +{m['projected_gain']:g} potential points for this skill "
                    f"(confidence {m['confidence']:g}). {m['rationale']}"
                ),
            })
        matching = [a for a in assessments if a.get("skill_id") == sid]
        if matching:
            a = matching[0]
            out.append({
                "kind": "assessment" if not gap["eligible"] else "reassessment",
                "title": a["title"],
                "skill_id": sid,
                "course_id": a.get("course_id"),
                "assessment_id": a["id"],
                "priority": round(gap["priority"] + 0.1, 3),
                "explanation": (
                    f"{'No verified evidence' if not gap['eligible'] else 'A gap of ' + str(gap['gap']) + ' points'} "
                    f"exists in {gap['skill_name']}. A verified assessment ('{a['title']}') produces evidence "
                    "that can be counted by the Skill Twin."
                ),
            })
        if not candidates and not matching:
            out.append({
                "kind": "reassessment",
                "title": f"Reassessment for {gap['skill_name']}",
                "skill_id": sid,
                "course_id": None,
                "assessment_id": None,
                "priority": gap["priority"],
                "explanation": (
                    f"{gap['skill_name']} is required for {role_title}, but no mapped course or assessment "
                    "is configured. Ask an administrator to publish one; no automatic claim of competency is made."
                ),
            })
    seen: set[tuple[str, str]] = set()
    unique = []
    for r in sorted(out, key=lambda r: (-r["priority"], r["title"])):
        key = (r["kind"], str(r["course_id"] or r["assessment_id"] or r["title"]))
        if key not in seen:
            seen.add(key)
            unique.append(r)
    return unique
