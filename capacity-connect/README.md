# CAPACITY CONNECT 2.0

**AI-Powered Skill Twin, Adaptive Learning & Competency Intelligence Platform**

A complete, functional, end-to-end modular monolith that answers five questions for every learner: *What skills do I have? What proves them? What is missing? What should I learn next? How ready am I for my target job role?*

> The original `MCS` repository contains an unrelated working Cadence Cycles e-commerce app. It is preserved untouched. This application is additive under `capacity-connect/`.

## Deliverable organisation

The ZIP `capacity-connect-2.0.zip` contains the contents of this tree at the ZIP root, organised exactly as requested:

```
frontend/     React 19 + Vite + TypeScript strict + Tailwind + shadcn-style UI
backend/      FastAPI + SQLAlchemy 2 + Alembic + Pydantic v2 + deterministic engines/RAG
database/     Alembic migrations, PostgreSQL init DDL, seeds documentation
docs/         13 required documents + official-requirements status
scripts/      local startup, verification, explicit demo reset
docker-compose.yml, Makefile, alembic.ini, .env.example, .gitignore, README.md
```

Generated artifacts (`node_modules/`, `.venv/`, `dist/`, `*.db`, `storage/`, test reports) are intentionally excluded.

## Quick start (no paid services, no Docker required)

```bash
cd capacity-connect
cp .env.example .env
make install
make db-upgrade
make db-seed
make dev
# Website: http://localhost:5173
# API:     http://localhost:8000/api/v1  ·  docs: http://localhost:8000/docs
```

`make dev` runs `scripts/dev.sh` (Uvicorn + Vite; Vite proxies `/api/v1` to the backend). To verify everything:

```bash
bash scripts/verify.sh
cd frontend && npx playwright test --config=playwright.api.config.ts
cd frontend && npx playwright test --config=playwright.config.ts   # needs Playwright Chromium
```

## Quick Demo Login (development only)

`APP_ENV=development` / `DEMO_MODE=true` exposes one-click Student / Trainer / Admin buttons on `/login`. They call the real `POST /api/v1/auth/login` endpoint; credentials are served by the dev-only backend, never compiled into a production bundle, and the feature is disabled in production.

| Role | Email | Password |
| --- | --- | --- |
| Demo Student | `demo.student@capacityconnect.dev` | `Demo@Student123` |
| Demo Trainer | `demo.trainer@capacityconnect.dev` | `Demo@Trainer123` |
| Demo Admin | `demo.admin@capacityconnect.dev` | `Demo@Admin123` |

All demo records are **clearly labelled synthetic** and are never used to claim real-world AI accuracy. `scripts/reset-demo.sh` is explicit, development-only and removes only demo-owned rows.

## What is implemented

* Auth/RBAC: Argon2, short-lived JWT, rotating refresh tokens, reuse detection, logout/revocation, profile, password recovery, trainer applications, production config validation.
* Learning: course catalogue/detail, modules/lessons, enrolment, progress, skill mappings, resources, offline packs with versioned downloads and safe sync.
* Assessment: MCQ/multi-select/true-false/short-answer, adaptive difficulty, attempt limits, hidden answer keys, practical uploads, configurable rubrics, draft vs final evaluation.
* Evidence-based Skill Twin: verified scores recomputed from persisted evidence, history, radar, freshness, evidence timeline; no evidence = no verified competency.
* Explainable intelligence: weighted-attainment Role Readiness (`100 × Σ(w·min(verified/required,1))/Σw`), gap arithmetic, persisted recommendations, learning paths, What-If projections that never modify verified records.
* Course-grounded RAG: authorised PDF/text upload, page-aware chunks, deterministic local embeddings, course isolation, citations, untrusted-content handling, retrieval-only fallback and honest insufficient-context response.
* Trainer/admin: cohort heatmap + CSV, content drafts with approval gate, trainer matching, early intervention, analytics, users/approvals, competency/role requirements, audit logs, AI operations, settings.
* Engagement: consented/revocable public portfolio, verifiable certificates, real-data Skill Passport PDF, evidence-only badges/streaks, notifications.
* Public pages: landing, features, how-it-works, about, contact, certificate verification, public portfolio; en/ta/hi language selector with persistent preference.
* Frontend integration: every screen calls the live API through typed services; no dead buttons, placeholder dashboards or fabricated AI results.

## Verified results (2026-12-15)

| Check | Result |
| --- | --- |
| Backend Pytest | **94 passed**, 1 warning, 76.52s (includes migrations and PostgreSQL 16 integration) |
| Frontend Vitest/RTL | **6 passed** |
| TypeScript strict + production build | clean; Vite 6 build succeeded; largest chunk 468.34 kB (132.39 kB gzip) |
| Playwright API E2E | **1 passed** — full P0 journey + RBAC, simulation, portfolio consent/revocation |
| Playwright browser E2E | **2 passed** — public/student navigation and trainer/admin workspaces |
| Live startup | Uvicorn + Vite started; `/health`, `/config`, `/api/v1/config`, SPA roots and proxied demo accounts returned 200 |
| P0 exit journey | Student logs in → selects target role → takes assessment → receives Skill Twin → identifies gaps → enrols in recommended course → completes practical work → trainer evaluates using rubric → verified evidence recorded → Skill Twin updates → Role Readiness recalculates |

No skipped test is reported as passed. See [`docs/IMPLEMENTATION_STATUS.md`](docs/IMPLEMENTATION_STATUS.md), [`docs/testing.md`](docs/testing.md) and [`docs/KNOWN_ISSUES.md`](docs/KNOWN_ISSUES.md).

## Docker

```bash
docker compose up --build
# db:5432 · backend:8000 · frontend:5173
```

Compose uses PostgreSQL 16, applies Alembic migrations, seeds demo data only when empty, and sets `VITE_API_PROXY_TARGET=http://backend:8000`. **Docker CLI is unavailable in the build sandbox**, so this exact command was not executed here; the local no-Docker startup and production build were verified instead. See `docs/deployment.md` and K3/K13.

## Production

```bash
APP_ENV=production DEMO_MODE=false \
SECRET_KEY=<strong-32+-char-random-secret> \
DATABASE_URL=postgresql+psycopg://... \
CORS_ORIGINS=https://your-domain.example \
STORAGE_BACKEND=s3 ...
```

Startup validation rejects demo mode, weak/default secrets, SQLite and wildcard CORS. Build the SPA with `cd frontend && npm run build`; FastAPI serves `frontend/dist` at `/` when present, keeping `/api/v1` on the same origin. Configure SMTP for real password-reset delivery. Optional `USE_PGVECTOR`, semantic embeddings and an LLM provider are never required for core workflows.

## Official SIH statement — action required

**No official problem statement PDF, ID, URL or attachment was supplied.** `docs/official-requirements.md` is marked **NOT VERIFIED**; R1–R34 are brief-derived and no official ID, title, sponsor, mandatory requirement or judging criterion has been invented. Please supply the official statement so the requirements map can be re-validated. Until then, the implementation follows the user's master brief and non-negotiable rules.

## Documentation

`docs/official-requirements.md`, `architecture.md`, `database-design.md`, `api-documentation.md`, `ai-ml-documentation.md`, `rag-documentation.md`, `security.md`, `deployment.md`, `testing.md`, `IMPLEMENTATION_STATUS.md`, `KNOWN_ISSUES.md`, `demo-guide.md`, `future-scope.md`.

## Environment notes

* Sandbox Python 3.11.2; code targets 3.12+ and backend Docker image uses `python:3.12-slim`.
* Local zero-config DB is SQLite; PostgreSQL 16 is used in Docker and verified in tests via `pgserver`.
* No LLM, pgvector, sentence-transformers or SMTP credentials are required; deterministic fallbacks are documented.
* No commit, push or deployment was performed.
