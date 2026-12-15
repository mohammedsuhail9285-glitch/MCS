# Official SIH Requirement Validation

**Status: NOT VERIFIED — the official problem statement document was not supplied.**

## What was available

| Item | Finding |
| --- | --- |
| Repository at start of work | `mohammedsuhail9285-glitch/MCS`, branch `arena/c800f7ce-mcs`, base commit `437c9bf`. It contained a complete Next.js/Express/Prisma bicycle e-commerce application. |
| Attached files / uploads in the conversation | **None.** No PDF, DOCX, image or text problem statement was attached. |
| Files in repository mentioning SIH / Smart India Hackathon / problem ID | **None** (`grep -ril` across the checkout returned no matches other than incidental binary strings). |
| Official problem statement ID | **Unknown — not invented.** |
| Official title | **Unknown — not invented.** |
| Sponsoring organisation / ministry | **Unknown — not invented.** |
| Official judging criteria | **Unknown — not invented.** |

Because the document was not supplied, its ID, title, sponsoring organisation and mandatory requirements **could not be verified**. This file records that gap rather than fabricating an official source. If the official PDF is supplied later, re-run this validation and replace the "brief-derived" labels below.

## Source actually used

The **user-provided master brief** ("CAPACITY CONNECT 2.0 — ULTIMATE GRAND MASTER PROMPT") is the only requirements source available. It is treated as a *product specification*, not as an official SIH document. Every item below is therefore labelled **brief-derived**, with the brief's own milestone (P0/P1/P2) used as the priority signal. No claim is made that any of these are official mandatory judging requirements.

## Requirement → implementation map

Legend: **M** = mandatory per the brief's P0 stage / non-negotiable rules; **A** = additional innovation per the brief (P1/P2 or optional); **V** = verified by an automated test in this repository.

| # | Brief-derived requirement | Class | Implementation | Verification |
| --- | --- | --- | --- | --- |
| R1 | Inspect repo, preserve working code, no destructive overwrites | M | Additive `capacity-connect/` tree; root e-commerce app untouched | `docs/architecture.md`, repo diff |
| R2 | Documented requirements, status, known issues | M | `docs/` (13 documents) | This file, `IMPLEMENTATION_STATUS.md` |
| R3 | React 19 / Vite / TS strict / FastAPI / SQLAlchemy 2 / Alembic / PostgreSQL | M | `frontend/`, `backend/`, `database/migrations` | `npm run build`, `pytest` |
| R4 | Auth + RBAC (student/trainer/admin), Argon2, JWT, refresh rotation, logout | M | `app/core/security.py`, `app/api/v1/endpoints/auth.py` | `test_auth.py`, `test_rbac.py` |
| R5 | Course catalogue, details, enrollment, modules, lessons, materials, progress | M | `endpoints/courses.py` | `test_courses.py` |
| R6 | MCQ / multi-select / true-false / short answer / file & project submissions, history | M | `endpoints/assessments.py` | `test_assessments.py` |
| R7 | Configurable rubrics with criterion→competency mapping, auto score, evidence only after final evaluation | M | `services/evaluation_service.py` | `test_rubric_evidence.py` |
| R8 | Dynamic Skill Twin from real data: score, target, level, evidence count, history, radar, freshness | M | `engines/scoring.py`, `endpoints/skill_twin.py` | `test_skill_twin.py` |
| R9 | Skill gap analysis with explanation per gap | M | `engines/gap.py` | `test_gap_readiness.py` |
| R10 | Target Role Readiness, admin-configurable roles/requirements, weighted attainment formula, eligible verified scores only | M | `engines/readiness.py` | `test_gap_readiness.py` (includes brief's numeric example) |
| R11 | Personalised recommendations with explanation | M | `engines/recommendations.py` | `test_recommendations.py` |
| R12 | Dev-only labelled seed (1 admin, 2 trainers, 5 students, courses, assessments, roles, evidence, paths) | M | `app/db/seed.py` | `test_seed.py` |
| R13 | Quick Demo Login via real backend auth; disabled in production | M | `/auth/demo/accounts`, frontend `QuickDemoLogin` | `test_demo_mode.py`, `frontend/src/tests/basic.test.tsx`, `frontend/e2e/ui.spec.ts` |
| R14 | No fabricated AI results; deterministic local fallback; no synthetic accuracy claims | M | `engines/`, `rag/` | `test_ai_integrity.py` |
| R15 | Input validation (frontend Zod, backend Pydantic), API-level authorization, ownership checks | M | `schemas/`, `core/permissions.py` | `test_rbac.py`, `test_security.py` |
| R16 | Migrations, no destructive auto-schema in production | M | `database/migrations/versions/0001_initial_schema.py`, `0002_role_readiness_snapshots.py`, `0003_offline_pack_ownership.py` | `test_migrations.py` |
| R17 | Automated tests for critical workflows; no skipped tests reported as passed | M | `backend/tests`, `frontend/src/tests`, `frontend/e2e` | `scripts/verify.sh`: 94 backend + 6 frontend + 3 Playwright tests executed |
| R18 | P0 exit journey end-to-end with persistent records | M | student login → role → assessment → twin → gaps → enrolment → practical → rubric → evidence → twin → readiness | `test_p0_journey.py`, `frontend/e2e/api.spec.ts` |
| R19 | What-If simulator, no writes to verified records | A | `engines/simulation.py` | `test_simulation.py` |
| R20 | Skill decay / freshness ≥ 90 days, freshness ≠ mastery | A | `engines/freshness.py` | `test_freshness.py` |
| R21 | Adaptive difficulty rules (80/60), no repeats, coverage, attempt limits | A | `engines/adaptive.py` | `test_adaptive.py` |
| R22 | Course-grounded RAG, citations, isolation, insufficient-context, injection containment | A | `rag/` | `test_rag.py` |
| R23 | Cohort heatmap, filters, privacy | A | `endpoints/trainer.py` | `test_heatmap.py` |
| R24 | AI-assisted draft quizzes/flashcards, trainer approval gate | A | `rag/service.py`, `api/v1/endpoints/rag.py` | `test_content_drafts.py` |
| R25 | Public verified portfolio, consent, unpredictable slug, revocation | A | `endpoints/portfolio.py` | `test_portfolio.py` |
| R26 | Evidence-based gamification, anti-farming | A | `engines/gamification.py` | `test_gamification.py` |
| R27 | English / Tamil / Hindi with i18next | A | `frontend/src/i18n` | `frontend/src/tests/basic.test.tsx` |
| R28 | Offline study packs, sync-safe, service worker | A | `api/v1/endpoints/engagement.py`, `public/sw.js` | `test_offline.py` |
| R29 | Trainer matching, early intervention | A | `engines/matching.py`, `engines/intervention.py` | `test_matching_intervention.py` |
| R30 | PDF Skill Passport, verifiable certificates | A | `utils/pdf.py` | `test_passport_certificates.py` |
| R31 | Notifications, admin analytics from real queries, audit logs | A | `endpoints/admin.py` | `test_admin_analytics.py` |
| R32 | Public pages, password recovery, responsive/a11y, SEO, Docker | A | `frontend/src/features/public`, `frontend/index.html` | production build + 2 executed browser E2E tests |
| R33 | 30 named modules, ~55 minimum DB entities, versioned `/api/v1` contracts | A/M | `app/models/` (65 mapped tables), `app/api/v1/router.py` (106 documented API paths) | `test_schema_contract.py` |
| R34 | SIH demonstration workflow | A | `docs/demo-guide.md` | `backend/tests/test_p0_journey.py`, `frontend/e2e/api.spec.ts`, `frontend/e2e/ui.spec.ts` |

## Mandatory vs additional innovations (per the brief, not official)

* **Mandatory (P0 / non-negotiable rules):** R1–R18, plus the security, testing, documentation and data-integrity rules in section 4 of the brief.
* **Additional innovations (P1/P2):** R19–R34. The brief explicitly says "Do not assume that every feature in this prompt is mandatory".
* **Out of scope / explicitly not invented:** official problem ID, official title, sponsor, official judging rubric, real-world AI accuracy claims, guaranteed learning gains.

## Action required from the user

Attach the official SIH problem statement PDF (or its ID and URL) so that `ID`, `title`, `sponsor` and any genuinely mandatory requirements can be verified and this map re-checked. Until then, no statement in this repository should be presented as an official requirement.


## Verification status (2026-12-15)

All R1–R34 items are implemented in the delivered `capacity-connect/` tree and are covered by the final regression described in `IMPLEMENTATION_STATUS.md` and `testing.md`. **This is verification against the user's brief, not against an official SIH statement.** The official statement is still required before the mandatory/additional classification can be validated. No official ID, title, sponsor or judging criterion has been added to this document.
