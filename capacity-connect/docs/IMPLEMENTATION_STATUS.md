# Implementation Status

**Last updated:** 2026-12-15 (UTC). Branch `arena/c800f7ce-mcs`. This is the verified status of the additive `capacity-connect/` application; the pre-existing root Cadence Cycles app is untouched.

## Official validation

**NOT VERIFIED.** No official SIH problem-statement PDF, ID, URL or attachment was supplied. `docs/official-requirements.md` therefore labels R1–R34 as *brief-derived* and does **not** invent an official ID, title, sponsor, mandatory list or judging rubric. The user must supply the official statement to close K1. The implemented feature set follows the user's master brief and non-negotiable rules, not an unverified official document.

## Architecture and delivery

| Area | Status | Evidence |
| --- | --- | --- |
| Additive modular monolith | VERIFIED | `capacity-connect/` contains independent `frontend/`, `backend/`, `database/`, `docs/`, `scripts/`. |
| Locked backend stack | VERIFIED | FastAPI, Pydantic v2, SQLAlchemy 2, Alembic, Argon2, JWT, Pytest/HTTPX; optional PostgreSQL 16; deterministic engines; local RAG fallback. |
| Locked frontend stack | VERIFIED | React 19.3.1, TypeScript strict, Vite 6, Tailwind, shadcn-style primitives, Lucide, React Router, TanStack Query, Axios, React Hook Form, Zod, Recharts, date-fns, i18next. |
| Database | VERIFIED | 65 mapped tables; migrated database has 66 physical tables including `alembic_version`; three Alembic revisions; PostgreSQL 16 integration test passes via `pgserver`. |
| No paid AI dependency | VERIFIED | `LLM_PROVIDER=none`; RAG is retrieval-only with verbatim excerpts and page citations; all core intelligence is rule-based. |
| Production build | VERIFIED | `cd frontend && npm run build` passes; `tsc --noEmit` clean; manual chunks keep each bundle under 500 kB. |
| Backend + frontend live startup | VERIFIED | Uvicorn on `0.0.0.0:8000` and Vite on `0.0.0.0:5173`; `/health`, `/config`, `/api/v1/config`, SPA root, Vite root and `/api/v1/auth/demo/accounts` through the proxy all returned 200. |
| Docker Compose startup | **NOT VERIFIED IN SANDBOX** | `docker` is not installed here. Compose YAML parsed successfully; Dockerfiles and Vite proxy target were reviewed and corrected; local no-Docker startup was verified instead. See K3/K13. |
| Commit / push / deploy | NOT DONE | No authorization was given to commit, push or deploy. |

## Stage status

Legend: **PASS** = implemented and covered by executed tests; **PASS WITH LIMITATION** = implemented and tested, with an explicit documented limitation; **NOT VERIFIED** = external prerequisite unavailable.

| Stage | Status | Evidence |
| --- | --- | --- |
| P0.1 Inspection / requirements / architecture | PASS WITH LIMITATION | Repo inspected, additive design documented, 13 docs present; official SIH statement still missing (K1). |
| P0.2 Frontend / backend / database foundation | PASS | Migrations, strict typecheck, production build, live servers, 65 mapped tables. |
| P0.3 Auth / RBAC | PASS | `test_auth.py`, `test_rbac.py`, `test_security.py`, `test_demo_mode.py`; Argon2, refresh rotation/reuse detection, production config rejection. |
| P0.4 Courses / modules | PASS | `test_courses.py`; catalogue, detail, enrolment, progress, lesson completion, skill mappings, resource download. |
| P0.5 Assessments / practical / rubric | PASS | `test_assessments.py`, `test_rubric_evidence.py`, `test_adaptive.py`; draft evaluations create no evidence, final evaluations create replaceable evidence. |
| P0.6 Skill Twin | PASS | `test_skill_twin.py`; evidence-derived scores, history, radar, evidence timeline, freshness. |
| P0.7 Skill gap | PASS | `test_gap_readiness.py`; explained gaps and priority formula. |
| P0.8 Target role readiness | PASS | `test_gap_readiness.py`; `Attainment = min(verified/required,1)` and `Readiness = 100 × Σ(w·attainment)/Σw`; verified-only; persisted snapshots. |
| P0.9 Recommendations | PASS | `test_recommendations.py`; persisted recommendations and explained learning paths. |
| P0.10 Demo seed / Quick Demo Login | PASS | `test_seed.py`, `test_demo_mode.py`, browser E2E; dev-only, clearly labelled, production-disabled. |
| **P0 exit journey** | **PASS** | `backend/tests/test_p0_journey.py` and `frontend/e2e/api.spec.ts` execute the exact journey: student logs in → selects target role → takes assessment → receives Skill Twin → identifies gaps → enrols in recommended course → completes practical work → trainer evaluates using rubric → verified evidence recorded → Skill Twin updates → Role Readiness recalculates. |
| P1.1 What-If | PASS | `test_simulation.py`, API E2E; read-only projections, transparent assumptions, no evidence created. |
| P1.2 Freshness / decay | PASS | `test_freshness.py`; ≥90-day flag, no automatic score decay. |
| P1.3 Adaptive difficulty | PASS | `test_adaptive.py`; >80 increase, <60 decrease + hint, 60–80 hold, no repeats, coverage and attempt limits. |
| P1.4 RAG doubt assistant | PASS WITH LIMITATION | `test_rag.py`; course isolation, page citations, untrusted-content handling, insufficient context. No LLM configured → retrieval-only excerpts (K6). |
| P1.5 Cohort heatmap | PASS | `test_heatmap.py`, aggregate heatmap route, CSV export, privacy checks. |
| P1.6 AI-assisted drafts | PASS WITH LIMITATION | `test_content_drafts.py`; grounded extractive drafts, editable, trainer approval required. Optional LLM not configured (K6). |
| P1.7 Public portfolio | PASS | `test_portfolio.py`, API E2E; consent, unpredictable slug, approved items only, revocation → 404. |
| P1.8 Gamification | PASS | `test_gamification.py`; verified-evidence-only badges/streaks. |
| P1.9 Multilingual | PASS WITH LIMITATION | `frontend/src/i18n` en/ta/hi, persistent selector, locale formatting, Tamil/Hindi fonts; partial dictionaries fall back to English (K10), course materials untranslated (K11). |
| P1.10 Offline packs | PASS | `test_offline.py`; versioning, download, service-worker cache, validated sync, zero verified evidence from offline work. |
| P1.11 Trainer matching / early intervention | PASS | `test_matching_intervention.py`; observable signals only. |
| P1.12 PDF certificates / Skill Passport | PASS | `test_passport_certificates.py`; real authenticated data extracted from PDF; verifiable certificate codes. |
| P1.13 Notifications / admin analytics | PASS | `test_admin_analytics.py`; live aggregate queries and audit/AI-operation logs. |
| P2.1 Public marketing / support pages | PASS | Landing, features, how-it-works, about, contact, certificate verification, public portfolio; browser E2E navigates public pages. |
| P2.2 Password recovery / support | PASS WITH LIMITATION | Secure token workflow; email log transport in development, SMTP required for production (K7). Contact form persisted for admin review. |
| P2.3 Responsive / accessibility | PASS WITH LIMITATION | Tailwind responsive layouts, semantic labels, keyboard focus styles, language selector; desktop browser E2E passed. No automated axe audit or mobile-device matrix (K14). |
| P2.4 Security / performance | PASS WITH LIMITATION | Security tests, production-config validation, secure headers, RBAC, audit, upload validation, CORS allowlist; production build with manual chunks. No load/stress benchmark or SAST scan (K14). |
| P2.5 Full regression / E2E | PASS | 94 backend tests, 6 frontend unit tests, 1 API E2E test, 2 browser E2E tests; no skipped tests reported as passed. |

## Final regression results (executed)

| Command | Result |
| --- | --- |
| `PYTHONPATH=backend backend/.venv/bin/python -m pytest backend/tests -q --disable-warnings` | **94 passed, 1 warning in 76.52s** |
| `cd frontend && npm test` | **6 passed (2 files)** |
| `cd frontend && npm run typecheck` | clean, no TypeScript errors |
| `cd frontend && npm run build` | production bundle built; 8 chunks, largest 468.34 kB / 132.39 kB gzip |
| `cd frontend && npx playwright test --config=playwright.api.config.ts` | **1 passed** (live P0 API journey) |
| `cd frontend && E2E_BASE_URL=http://127.0.0.1:5173 PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/tmp/chromium LD_LIBRARY_PATH=/tmp/al2023/lib npx playwright test --config=playwright.config.ts` | **2 passed** (public/student navigation; trainer/admin workspaces) |
| `curl http://127.0.0.1:8000/health` | `{"status":"ok",...}` |
| `curl http://127.0.0.1:8000/config`, `curl http://127.0.0.1:5173/api/v1/config` | 200; feature flags only |
| `curl http://127.0.0.1:8000/` and `curl http://127.0.0.1:5173/` | 200; SPA HTML |
| `curl http://127.0.0.1:5173/api/v1/auth/demo/accounts` | 200; dev-only synthetic demo accounts |

Terminal output from both live servers was checked after the final regression: no `ERROR`, `Traceback` or unhandled exception appeared. The 403 responses in the API log are expected RBAC rejections when trainer/admin dashboards request student-only enrolment data.

Browser E2E used a local Chromium 158 executable because the sandbox blocks Playwright's CDN; the Playwright configuration supports a standard `npx playwright install chromium` browser on normal machines. No tests were skipped and no unexecuted suite is reported as passed.

## Known unresolved blockers

1. **K1 — official SIH statement not supplied.** Supply PDF/ID/URL to verify official mandatory requirements and re-check the mapping.
2. **K3/K13 — Docker CLI unavailable.** `docker compose up --build` was not executed; the local no-Docker path and production build were verified instead.
3. Optional integrations (pgvector, sentence-transformers, LLM, SMTP) remain off by design; all have deterministic local fallbacks and are documented in `KNOWN_ISSUES.md`.

See `docs/testing.md`, `docs/KNOWN_ISSUES.md`, `docs/demo-guide.md` and `docs/deployment.md`.
