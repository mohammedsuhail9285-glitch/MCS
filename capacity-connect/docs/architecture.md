# Architecture

## Decision: additive modular monolith

The checkout already contained a working Next.js 14 + Express + Prisma e-commerce application. The CAPACITY CONNECT brief locks a different stack and forbids overwriting working code. Therefore the new system lives in `capacity-connect/` as an independent **modular monolith**: one FastAPI process, one PostgreSQL database, one React SPA, no microservices, no queue broker. Nothing in the root application is imported, modified or deleted.

```
Browser (React 19 SPA)
   │  /api/v1/*  (same origin; Vite proxy in dev, FastAPI static mount in prod)
   ▼
FastAPI app
   ├── api/v1/endpoints   HTTP contracts, Pydantic v2 validation, status codes
   ├── core                config, Argon2/JWT security, RBAC, rate limit, audit
   ├── services            transactional use-cases (enrol, grade, publish…)
   ├── engines             pure deterministic computation (no DB writes unless explicit)
   ├── rag                 extraction → chunking → embeddings → retrieval → grounded generation
   ├── models              SQLAlchemy 2 declarative tables (UUID PKs, UTC timestamps)
   └── db                  engine/session, Alembic integration, demo seed
   ▼
PostgreSQL 16  (SQLite for zero-config dev/tests)
   + local object storage (dev) / S3-compatible (prod)
```

## Request flow example (rubric evaluation → Skill Twin)

`POST /api/v1/submissions/{id}/evaluate` → `require_roles(TRAINER)` + ownership check → Pydantic validation → `services/evaluation_service.evaluate_submission()` in one transaction: criterion scores → weighted final score → `skill_evidence` rows (only when status=`final`) → `engines/scoring.recompute_user_skill()` → `skill_score_history` → `skill_freshness` → `engines/readiness.calculate()` snapshot → notification + audit log. The student's next `GET /api/v1/skill-twin/me` reads those persisted rows; nothing is computed in the browser and nothing is fabricated.

## Engines are pure and explainable

All intelligence modules are deterministic Python functions over plain data structures. They receive DB rows via services, return structured results containing an `explanation`/`rationale` string, and never call an external model. `engines/simulation.py` is read-only by construction: it accepts a snapshot and returns projections; it has no session/flush path.

| Engine | Rule source | Writes |
| --- | --- | --- |
| `scoring.py` | weighted evidence confidence × recency | called by services, writes user_skills/history |
| `gap.py` | target − verified, weight × impact priority | none |
| `readiness.py` | `100 Σ(w·min(v/r,1))/Σw` | none |
| `recommendations.py` | gaps × course-skill map × history | writes recommendations on explicit refresh |
| `simulation.py` | declared per-mapping projected gain | none (read-only) |
| `adaptive.py` | >80 ↑, <60 ↓ + hint, 60–80 hold | session state only |
| `freshness.py` | ≥90 days since last verification | freshness rows on explicit refresh |
| `matching.py` | expertise, gaps, availability, capacity, specialisation | assignments on request |
| `intervention.py` | failures, decline, inactivity, unfinished tasks | flags on explicit refresh |
| `gamification.py` | verified evidence milestones only | badges/streaks |

## RAG pipeline

`upload → validate (extension, magic bytes, size) → extract text with page numbers → sanitise/injection-tag → overlapping word-window chunks → deterministic hashed embeddings (or sentence-transformers / pgvector when configured) → course-scoped cosine retrieval → grounded answer (LLM only if configured) → citations {document, page, excerpt}`. If retrieval is empty the API returns `status: insufficient_context` and an honest message. Documents are treated as untrusted data; retrieved chunks can never alter system instructions. See `rag-documentation.md`.

## Multi-tenancy and privacy boundaries

* Course isolation: every document/chunk query is joined to `documents.course_id` and guarded by an enrolment (student) or ownership (trainer) check.
* Portfolio isolation: public slug endpoint returns only `portfolio_items` explicitly approved by the student, never assessment responses or private evidence.
* RBAC at the API layer on every mutating route, plus resource-level ownership checks for submissions, portfolios, notifications, attempts and certificates.
* Production config validation at startup rejects demo mode, weak secrets, SQLite and wildcard CORS.

## Frontend

Feature-based modules under `src/features/`; typed service layer (`src/services/api.ts`, `src/types/api.ts`); TanStack Query for server state; React Hook Form + Zod for forms; React Router with `ProtectedRoute`; i18next for en/ta/hi; Recharts for radar/heat visualisation. Business rules live in the backend — the SPA never computes verified scores or readiness.

## Deployment

`docker-compose.yml`: `db` (PostgreSQL 16), `backend` (Alembic upgrade + seed-if-empty + uvicorn), `frontend` (Vite dev/preview). Production: build the SPA, serve static from FastAPI or an ingress, set `APP_ENV=production`, provide a strong secret and a managed PostgreSQL instance. See `deployment.md`.

## Request transaction and runtime configuration

`app/main.py` installs a per-request SQLAlchemy session in `request.state.db` for `/api/v1`; successful 2xx/3xx responses commit, 4xx/5xx and exceptions roll back, and the session is always closed. `get_db(request)` reuses that session so services and endpoints share one transaction. The SPA reads feature flags from `/api/v1/config` (an alias of `/config`); the endpoint exposes no secrets. When `frontend/dist` exists, FastAPI mounts the built SPA at `/` after all API routes, allowing a same-origin production deployment without CORS. Security headers are added to every response.

## Verified frontend integration

`frontend/src/features/` contains student, trainer, admin, public, auth, courses, assessments, intelligence, RAG, portfolio and engagement screens. `src/services/endpoints.ts` is a typed wrapper over the live API; TanStack Query handles server state; React Router `ProtectedRoute` enforces role gates in addition to backend RBAC. Browser E2E was executed against the live Vite proxy and real backend. See `testing.md`.
