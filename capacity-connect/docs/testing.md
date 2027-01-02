# Testing Strategy & Results

## Commands

From `capacity-connect/`:

```bash
bash scripts/verify.sh                       # backend Pytest + frontend Vitest + strict build
PYTHONPATH=backend backend/.venv/bin/python -m pytest backend/tests -q --disable-warnings
cd frontend && npm test
cd frontend && npm run typecheck
cd frontend && npm run build
cd frontend && npx playwright test --config=playwright.api.config.ts
cd frontend && npx playwright test --config=playwright.config.ts
```

`scripts/verify.sh` also runs the migration and PostgreSQL-integration tests explicitly before the full backend suite. Pytest uses an isolated temporary SQLite database and fresh seed per test; the PostgreSQL integration test starts an embedded PostgreSQL 16 instance with `pgserver`. No test drops an existing user database.

## Executed results (2026-12-15)

| Layer | Tool | Result |
| --- | --- | --- |
| Backend full suite | Pytest + FastAPI `TestClient`/HTTPX | **94 passed, 1 warning in 76.52s** |
| Alembic migrations | Pytest `test_migrations.py` | passed on fresh SQLite; included in full suite |
| PostgreSQL 16 portability | Pytest `test_postgres_integration.py` | passed with `pgserver`; included in full suite |
| Frontend unit / component | Vitest + React Testing Library | **6 passed** in 2 files |
| TypeScript strict | `tsc --noEmit` | clean |
| Production build | Vite 6 | built successfully; 8 chunks, largest 468.34 kB / 132.39 kB gzip |
| API-level E2E | Playwright request fixture | **1 passed** — full P0 journey plus RBAC, simulation read-only, portfolio consent/revocation |
| Browser E2E | Playwright Chromium | **2 passed** — public/student navigation; trainer/admin workspaces |
| Live startup | Uvicorn + Vite | `/health`, `/config`, `/api/v1/config`, SPA roots and proxied demo-accounts endpoint all 200 |

No test was skipped, and no unexecuted suite is reported as passed.

## Browser E2E environment

The sandbox blocks `cdn.playwright.dev`, so a local Chromium 158 executable was supplied via `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/tmp/chromium` with `LD_LIBRARY_PATH=/tmp/al2023/lib`. `playwright.config.ts` uses this executable only when the environment variable is set; on a normal machine run `npx playwright install chromium` and omit the variable. Both browser tests were executed against the live Vite frontend and real backend, not mocks.

## P0 journey asserted

`backend/tests/test_p0_journey.py` and `frontend/e2e/api.spec.ts` exercise the exact acceptance journey over HTTP with persistent DB rows:

> Student logs in → selects a target role → takes an assessment → receives a Skill Twin → identifies gaps → enrolls in a recommended course → completes practical work → trainer evaluates using rubric → verified evidence is recorded → Skill Twin updates → Role Readiness recalculates.

The API E2E additionally verifies persisted recommendations, `source: "persisted"`, enrolment persistence, final-only rubric evidence, a read-only What-If simulation (`evidence_created: 0`), student RBAC rejection, and public portfolio publish → read → revoke → 404.

## Security and integrity coverage

`test_security.py`, `test_rbac.py`, `test_demo_mode.py`, `test_ai_integrity.py`, `test_rag.py`, `test_portfolio.py`, `test_simulation.py` and `test_rubric_evidence.py` cover production configuration, refresh-token reuse, rate limiting, ownership checks, answer-key hiding, course isolation, prompt-injection containment, consent revocation, read-only projections, and draft-versus-final evidence. `test_passport_certificates.py` extracts text from the generated PDF to confirm real learner data rather than a static placeholder.
