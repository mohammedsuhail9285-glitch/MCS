# AI / ML & Explainable Engines

**Integrity statement.** No model in this application produces fabricated predictions, and no synthetic dataset is used to claim real-world accuracy. Every "AI" number is computed by a documented deterministic rule over persisted evidence. Optional LLM usage is confined to RAG answer phrasing and draft content; the core platform works with `LLM_PROVIDER=none`.

## Verified competency scoring (`engines/scoring.py`)

Eligible evidence = `skill_evidence.status == 'verified'` and `student_id`/`skill_id` match. Each evidence item contributes:

```
normalized_i = 100 × score_i / max_score_i
confidence_i = { rubric_evaluation: 1.00, project: 0.90, assessment: 0.80, adaptive_quiz: 0.80, manual: 0.70 }
recency_i    = 1.00 if age ≤ 180 days else 0.90 if ≤ 365 days else 0.80
weight_i     = confidence_i × recency_i
verified_score = round( Σ(normalized_i × weight_i) / Σ(weight_i), 1 )
level        = <40 Foundation | 40–59 Developing | 60–79 Proficient | ≥80 Advanced
```

Evidence with zero eligible rows produces `verified_score = 0`, `evidence_count = 0`, `eligible = false`. **Zero is never treated as verified competency.**

## Target Role Readiness (`engines/readiness.py`)

For each `competency_requirement(required_score r_i, weight w_i)`:

```
attainment_i = min(verified_score_i / r_i, 1)   if eligible_i else 0
readiness    = 100 × Σ(w_i × attainment_i) / Σ(w_i)
```

Worked example from the brief (equal weights, required 80/70/90, verified 60/70/45): `(0.75 + 1.0 + 0.5)/3 = 75.0%`. Missing evidence → attainment 0 and a `missing_skills` entry. Strong skills: attainment = 1. Priority improvements sorted by `w_i × (1 − attainment_i)` descending. Every response includes the formula, per-skill arithmetic and `calculated_at`.

## Gap analysis (`engines/gap.py`)

`gap = max(0, target − verified)`, `priority = round(gap × weight / 100, 2)`; explanation is a sentence naming current, target, evidence count and the requirement weight. Skills with no evidence are labelled `no_verified_evidence`, not "score 0 achieved".

## Recommendations (`engines/recommendations.py`)

For each gap: find `course_skill_mappings` for that skill (excluding completed courses), else the highest-coverage assessment, else a reassessment. Priority = gap priority + role weight bonus − learning-history repetition penalty. Every item carries a human-readable `explanation` referencing the actual numbers. Refresh persists `recommendations` + `learning_paths`/`learning_path_items`.

## What-If simulation (`engines/simulation.py`)

Declared assumption (transparent, not a learned prediction): each `course_skill_mapping` has `projected_gain` (0–40 points) and `confidence` (0–1). For a selected set of learning items:

```
gain = projected_gain × confidence × (1 − current/100)
projected_score = min(100, current + Σ gain)     # capped, no evidence created
projected_readiness = readiness(projected_scores, same requirements)
```

Only eligible current scores are used. Output separates `current` / `projected` values, states "projection, not a guarantee", and never writes to `user_skills`, `skill_evidence` or `skill_score_history`.

## Adaptive difficulty (`engines/adaptive.py`)

Per answer: `pct > 80 → difficulty + 1`, `pct < 60 → difficulty − 1 and expose hint`, else unchanged (clamped 1–5). Selection excludes `seen_question_ids`, prefers uncovered skills, enforces `max_attempts`, records `difficulty_history`, and never returns answer keys.

## Skill freshness (`engines/freshness.py`)

`days_since = (utcnow − last_verified_at).days`; `needs_refresh = days_since ≥ 90`. Freshness is a separate dimension: **mastery is never decayed automatically**; no configured decay policy reduces a verified score.

## Trainer matching & early intervention

Matching score = `0.4×expertise(gap skills) + 0.2×availability + 0.2×capacity + 0.2×course specialisation`, with a breakdown returned as the explanation. Intervention signals: ≥2 failed attempts in a skill, score decline ≥15 points, ≥14 days inactivity, unfinished enrolments. Recommendations are actionable (e.g. "offer a short reassessment") and contain no personal or psychological judgments.

## Gamification

Badges are awarded only from verified outcomes: first verified evidence, 3 verified competencies, ≥80 verified score, ≥5 evidence items, 7-day evidence-based streak. Unique `(user_id, badge_id)` and a cooldown prevent repeated trivial assessments from farming awards. Passive lesson completion only affects course progress, never competency badges.

## Optional ML dependencies

`numpy`, `pandas`, `scikit-learn`, `joblib` are used for deterministic vector maths / TF-IDF diagnostics and are declared in requirements. `sentence-transformers` is optional (`RAG_EMBEDDING_BACKEND=sentence-transformers`) and not required to run the app. No trained model checkpoint is shipped; the local hashed embedding is deterministic and reproducible.

## Verification and integrity

The deterministic engines are exercised by `test_skill_twin.py`, `test_gap_readiness.py`, `test_recommendations.py`, `test_simulation.py`, `test_freshness.py`, `test_adaptive.py`, `test_gamification.py`, `test_matching_intervention.py` and `test_ai_integrity.py`. `test_simulation.py` and `frontend/e2e/api.spec.ts` assert `evidence_created: 0` and no verified-score mutation. The worked equal-weight readiness example (required 80/70/90, verified 60/70/45 → `(0.75 + 1.0 + 0.5)/3 = 75.0%`) is covered in `test_gap_readiness.py`. No synthetic dataset is used to claim real-world model accuracy.
