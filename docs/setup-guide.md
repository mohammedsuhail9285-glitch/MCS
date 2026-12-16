# Setup guide

## Prerequisites

- **Node.js 20+** (developed on Node 22)
- **PostgreSQL 15+** (the repo can run a real embedded PostgreSQL 17 for local dev)
- npm 10+
- No paid integrations required to run the store — COD checkout works without them.

## 1. Install and configure

```bash
npm run setup
```

This script:

1. installs root tooling, backend and frontend dependencies;
2. creates `database/node_modules → ../backend/node_modules` (lets the seed resolve Prisma);
3. generates the Prisma client from `database/prisma/schema.prisma`;
4. copies `backend/.env.example → backend/.env` and
   `frontend/.env.example → frontend/.env.local` if missing.

Review both env files. Development defaults work locally; production values are described
in `docs/deployment-guide.md`.

## 2. Start PostgreSQL

### Option A — bundled real PostgreSQL (recommended for a quick start)

```bash
npm run db:start
```

- Downloads/uses a real PostgreSQL 17 binary (via `embedded-postgres`).
- Listens on **127.0.0.1:5433**, user `postgres`, password `postgres`, database `cadence`.
- Data persists in `.pgdata/` at the repo root.
- Keep this terminal running. Stop with `npm run db:stop` (or Ctrl+C).
- Check with `PGPASSWORD=postgres psql -h 127.0.0.1 -p 5433 -U postgres -d cadence -c '\\dt'`.

### Option B — your own PostgreSQL

Create a database and user, then set in `backend/.env`:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/cadence?schema=public"
```

Ensure the user can create tables and (for `migrate dev`) a shadow database.

## 3. Create schema and seed

```bash
npm --prefix backend run db:deploy
npm --prefix backend run db:seed
```

- `db:deploy` applies the committed migrations (no shadow database required).
  Use `db:migrate` instead when you change the schema during development.
- `npm run setup` already generated the Prisma client; `db:generate` regenerates it.
- `db:seed` creates 6 categories, 18 bicycles, variants, stock, coupons, customers,
  sample orders/reviews and store settings.
- To start over later: `npm --prefix backend run db:reset` (drops and reseeds).

## 4. Run

```bash
npm run dev
```

| Service | URL |
| --- | --- |
| Storefront | http://localhost:3000 |
| Admin | http://localhost:3000/admin |
| API | http://localhost:4000/api |
| Health | http://localhost:4000/health |

Sample accounts:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@cadencecycles.dev` | `Admin@12345` |
| Customer | `demo@cadencecycles.dev` | `Customer@12345` |

## 5. Create a real administrator

Never register an admin through the public form. Use:

```bash
ADMIN_EMAIL=owner@yourshop.com ADMIN_PASSWORD='a-long-strong-password' ADMIN_NAME='Owner Name' \
  npm --prefix backend run admin:create
```

The command validates the password, hashes it with bcrypt and upserts an ADMIN account.

## Environment variables

### Backend (`backend/.env`)

| Variable | Purpose |
| --- | --- |
| `PORT` | API port (default 4000) |
| `NODE_ENV` | development / test / production |
| `LOG_LEVEL` | pino level |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | ≥24-char secrets (`openssl rand -hex 48`) |
| `ACCESS_TOKEN_TTL` | access JWT lifetime (default 15m) |
| `REFRESH_TOKEN_TTL_DAYS` | refresh lifetime (default 7) |
| `FRONTEND_URL`, `CORS_ORIGINS` | allowed storefront origins |
| `COOKIE_SECURE`, `COOKIE_DOMAIN` | cookie flags (secure = true behind HTTPS) |
| `RAZORPAY_*` | test/live keys + webhook secret (optional) |
| `CLOUDINARY_*` | image storage (optional; local fallback) |
| `EMAIL_*` | SMTP settings (optional; console fallback) |
| `API_PUBLIC_URL` | public API origin used in integrations |

### Frontend (`frontend/.env.local`)

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | browser API base; leave empty for same-origin proxy |
| `NEXT_PUBLIC_SITE_URL` | canonical site URL for metadata/sitemap |
| `API_URL` | server-side proxy target (default `http://localhost:4000`) |

## Available root scripts

| Command | Description |
| --- | --- |
| `npm run setup` | install + env bootstrap |
| `npm run db:start` / `db:stop` | local PostgreSQL helper |
| `npm run dev` | API + storefront together |
| `npm run build` | backend compile + Next production build |
| `npm run start` | run both production builds |
| `npm run test` | backend test suite in watch mode |
| `npm run test:backend` | backend tests once |
| `npm run test:e2e` | backend integration tests only |
| `npm run lint` | typecheck frontend + backend |
| `npm run typecheck` | typecheck both |

## Troubleshooting

**`Can't reach database server`** — PostgreSQL is not running or `DATABASE_URL` is wrong.
Start `npm run db:start` or point the URL at your server.

**`PrismaClientInitializationError`** — run `npm --prefix backend run db:generate` and
ensure the backend was installed.

**`@prisma/client did not initialize`** — regenerate the client; verify the output path
still points at `backend/node_modules/.prisma/client`.

**Seed cannot resolve `@prisma/client`** — recreate the symlink:
`ln -s ../backend/node_modules database/node_modules`.

**Port 3000/4000 in use** — stop the other process or set `PORT` (backend) and run
`npm --prefix frontend run dev -- -p 3001` (also update `FRONTEND_URL`/`API_URL`).

**Login succeeds but protected pages bounce to login** — you are probably opening the
frontend via a different host (e.g. `127.0.0.1` vs `localhost`). Use one origin and include
it in `CORS_ORIGINS` / `FRONTEND_URL`.

**Online payment option disabled** — Razorpay keys are not configured. Use COD or add test
keys to `backend/.env` and restart the API.

**Product images missing** — seed images live in `frontend/public/images`. Admin uploads
without Cloudinary are stored in `backend/uploads` and proxied at `/uploads`.

**Password reset link not emailed** — SMTP is not configured; the API logs the message and
returns the reset URL in non-production responses.
