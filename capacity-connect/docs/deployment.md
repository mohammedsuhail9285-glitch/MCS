# Deployment

## Local (zero external services)

```bash
cd capacity-connect
cp .env.example .env
make install && make db-upgrade && make db-seed
make dev
# frontend http://localhost:5173 · API http://localhost:8000/api/v1 · docs /docs
```

`DATABASE_URL=sqlite:///./capacity_connect.db` is the zero-config default. For a real PostgreSQL without Docker, this repository's verification harness can start an embedded PostgreSQL 16 (the `pgserver` wheel used by `test_postgres_integration.py`); otherwise point `DATABASE_URL` at any PostgreSQL 15+ instance.

## Docker Compose

```bash
docker compose up --build
# db:5432 · backend:8000 · frontend:5173
```

`database/docker/01-init.sql` installs `uuid-ossp` and attempts `vector` (optional). The backend container runs `alembic upgrade head` and a **development-only** demo seed when `DEMO_MODE=true`.

## Production checklist

1. `APP_ENV=production`, `DEMO_MODE=false`. The app refuses to start with insecure defaults.
2. Strong `SECRET_KEY` (≥32 random chars), managed PostgreSQL (`postgresql+psycopg://...`), explicit `CORS_ORIGINS` (no `*`), TLS at the ingress.
3. `STORAGE_BACKEND=s3` with a private bucket + scoped credentials; never commit `.env`.
4. `alembic upgrade head` as a release step; **never** `create_all` or `db:reset`.
5. Build the SPA (`cd frontend && npm run build`) and serve `dist/` via the ingress or FastAPI static mount; keep `/api/v1` on the same origin.
6. Configure `EMAIL_BACKEND=smtp` + SMTP credentials for real password recovery (otherwise the log transport is used and no email is sent).
7. Optional: `USE_PGVECTOR=true` (requires the extension), `RAG_EMBEDDING_BACKEND=sentence-transformers`, `LLM_PROVIDER` + key. None are required.
8. Backups, log retention and monitoring of `ai_operations` / `audit_logs`.
9. Never run `python -m app.db.seed --demo` or `scripts/reset-demo.sh` against production — both check `APP_ENV` and refuse.

## Verification in this workspace

`bash scripts/verify.sh` runs Alembic on a fresh SQLite DB, the full Pytest suite (including a real PostgreSQL 16 session via `pgserver`), frontend Vitest tests and `npm run build`. Results are recorded in `IMPLEMENTATION_STATUS.md`.

**Docker limitation:** the sandbox used to produce this build has no `docker` CLI, so `docker compose up --build` was **not executed**. The Compose YAML was parsed successfully (`db`, `backend`, `frontend` services); the Dockerfiles, PostgreSQL init script and `VITE_API_PROXY_TARGET=http://backend:8000` were reviewed, and the equivalent local no-Docker startup (`scripts/dev.sh`) plus the production frontend build were verified with live HTTP requests. Docker-based startup remains to be verified on a machine with Docker; it is listed as K3/K13 in `KNOWN_ISSUES.md`.
