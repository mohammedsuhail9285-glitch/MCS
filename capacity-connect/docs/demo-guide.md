# SIH Demonstration Guide

All data below is **clearly labelled synthetic development demo data**. It is created only by `python -m app.db.seed --demo` and is refused in production.

## Accounts (Quick Demo Login on the login page)

| Role | Email | Password |
| --- | --- | --- |
| Demo Student (Aarav, synthetic) | `demo.student@capacityconnect.dev` | `Demo@Student123` |
| Demo Trainer (Meera, synthetic) | `demo.trainer@capacityconnect.dev` | `Demo@Trainer123` |
| Demo Admin | `demo.admin@capacityconnect.dev` | `Demo@Admin123` |

One click calls `POST /api/v1/auth/login` — the same endpoint as manual login. Credentials come from `GET /api/v1/auth/demo/accounts`, which returns 404 in production.

## 18-step live demonstration

1. Login as **Demo Student**; note the `DEMO DATA` badge.
2. **Role Readiness** → choose *Backend Engineer* → inspect requirements (Python 80, Database 70, Problem Solving 90, weights).
3. **Assessments** → *Python Foundations Quiz* → answer MCQ/multi/true-false/short → submit; adaptive quiz shows difficulty changes.
4. **Skill Twin** → radar, evidence timeline, score history, freshness.
5. **Skill Gaps** → each gap shows the arithmetic and an explanation.
6. **Recommendations** → personalised learning path, every item explained.
7. **What-If Simulator** → compare "Databases in Practice" vs "Backend Project Studio"; current vs projected scores/readiness, explicitly *not guaranteed*, and verify no verified records changed.
8. **Courses** → enrol in the recommended course; complete a lesson; download the offline pack.
9. **Doubt Assistant** → ask "What does an index do?" → grounded answer with document + page citations; ask an out-of-scope question → honest `insufficient context`.
10. **Practical submission** → upload a small project file against *Backend API Project*.
11. Logout, login as **Demo Trainer** → **Submissions** → open the submission → rubric with 5 criteria (Code Quality, Logical Correctness, Documentation, Problem Solving, Implementation Quality), enter scores + feedback, **Save draft** → confirm no evidence appears, then **Finalise evaluation**.
12. Show the automatically computed final score and the resulting `skill_evidence` rows in the student's evidence trail.
13. Logout, login again as **Demo Student** → **Skill Twin** shows updated verified score and new score-history point.
14. **Role Readiness** shows the recalculated weighted attainment and last-calculated date.
15. **Skill Passport** → download the PDF (real authenticated data, verified vs projected clearly separated, verification ID).
16. **Public Portfolio** → consent checkbox → publish → open the unpredictable slug URL in a private window → revoke → confirm 404.
17. **Certificates** → verify a certificate code publicly; **Badges** shows evidence-based awards.
18. Login as **Demo Trainer** → **Cohort Heatmap** (filters, sorting, CSV export) → **Early Intervention** → **Trainer Matching**; login as **Demo Admin** → **Analytics**, **Audit Logs**, **AI Operations**.

## Reset

`python scripts/demo_reset.py --confirm` deletes **only** `is_demo=true` records and re-seeds. It refuses to run against production and never touches non-demo rows. No existing database is dropped or reset.

## Integrity notes for judges

* Every score shown traces to an evidence row with a source (assessment result or final rubric evaluation).
* What-If projections are visually separated and never persisted as evidence.
* No AI service is required; RAG answers are retrieval-only when `LLM_PROVIDER=none`, and say so.
* The 90-day freshness flag does not silently lower a verified score.

## Automated verification of this journey

`backend/tests/test_p0_journey.py` and `frontend/e2e/api.spec.ts` execute the P0 journey against persistent database records. `frontend/e2e/ui.spec.ts` executes Quick Demo Login and the student/trainer/admin navigation in a real browser. The API-level E2E additionally verifies portfolio revocation and read-only simulation. All three Playwright tests passed in the final regression; see `testing.md`.
