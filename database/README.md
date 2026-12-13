# Database

PostgreSQL schema, migrations and seed for Cadence Cycles.

```
database/
├── prisma/
│   ├── schema.prisma        # 26 models, enums, indexes, relations
│   ├── migrations/          # committed SQL migration history
│   └── seed.ts              # deterministic development seed
├── schema/                  # human-readable domain notes
├── seeds/                   # (reserved for additional fixture sets)
├── documentation/           # (reserved for generated database docs)
└── README.md
```

## Credentials in development

```
DATABASE_URL=postgresql://postgres:postgres@localhost:5433/cadence?schema=public
```

- `npm run db:start` at the repository root starts a real PostgreSQL 17 cluster with
  these credentials (data stored in `.pgdata/`).
- Any PostgreSQL 15+ server works: update `DATABASE_URL` in `backend/.env`.

## Commands

Run through the backend package because Prisma is installed there:

```bash
npm --prefix backend run db:generate   # generate client into backend/node_modules/.prisma
npm --prefix backend run db:migrate    # development migration
npm --prefix backend run db:deploy     # production migration
npm --prefix backend run db:seed       # seed sample data
npm --prefix backend run db:reset      # DANGER: drop + migrate + seed
npm --prefix backend run db:studio     # browse data
```

The `database/node_modules` symlink (created by `npm run setup` or manually with
`ln -s ../backend/node_modules database/node_modules`) lets the seed script resolve the
generated Prisma client and bcrypt without duplicating dependencies.

## Seed accounts (development only)

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@cadencecycles.dev` | `Admin@12345` |
| Customer | `demo@cadencecycles.dev` | `Customer@12345` |

Change these before any real deployment. Create a secure admin with:

```bash
ADMIN_EMAIL=you@shop.example ADMIN_PASSWORD='a-long-strong-password' \
  npm --prefix backend run admin:create
```

## Sample data notice

All products, prices, orders, reviews, business details and delivery promises are
fictional placeholders. Product images are original AI-generated catalog images. The
seed refuses to run against `NODE_ENV=production` unless `FORCE_SEED=1`.
