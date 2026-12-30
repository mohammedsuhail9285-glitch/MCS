# Maharaja Cycle Stores — Bicycle E-Commerce Platform

A complete, custom bicycle e-commerce platform for **Maharaja Cycle Stores** (Pollachi, Tamil Nadu — Est. 1995): **Next.js 14 storefront + Express/TypeScript API + PostgreSQL via Prisma**.

The storefront is styled after [bumsonthesaddle.com](https://bumsonthesaddle.com/) — announcement/USP bar, mega-menu header with search, full-width hero slider, Best Sellers & New Arrivals product carousels with Add-To-Cart, category showcase sections, proudly-Indian and top-brand grids, and a black footer with newsletter and payment badges. Everything is implemented in **plain Next.js + Tailwind CSS — there is no Shopify and no Liquid anywhere in this repository**; all pages are normal React/TypeScript code running on the Express API.

No assets, logo files or long text passages were copied from the reference site: imagery is AI-generated catalog photography and openly sourced product photos, and all section copy is original. All products, customers, reviews and orders are clearly labelled sample data. (Workspace/package names still use the original `cadence` naming.)

![Storefront](docs/assets/hero.jpg)

## What is included

| Area | Features |
| --- | --- |
| Storefront | Homepage, categories, product listing with filters/sort/pagination, product detail with variants and gallery, search with suggestions, compare, wishlist, cart drawer, multi-step checkout, order tracking, reviews |
| Accounts | Register, login, logout, refresh-token sessions, forgot/reset password, profile, password change, address book, order history and detail, cancellation |
| Admin | Dashboard analytics, products + variants + image upload, categories, inventory with movement history, orders (status flow, tracking, refunds), customers, review moderation, coupons, analytics, store settings, contact inbox, newsletter, audit log |
| Backend | REST API, JWT access + rotating refresh cookies, role-based access, Zod validation, rate limiting, security headers, CSRF origin guard, centralized errors, structured logging, transactional order/stock handling, Razorpay signature verification and webhooks, Cloudinary/local uploads, email abstraction |
| Database | Normalized PostgreSQL schema, 26 tables, indexes, constraints, versioned migration, deterministic seed |
| Quality | 24 backend integration/unit tests, 16 frontend unit tests, production build, responsive visual QA |

## Quick start (local development — exact startup order)

Requirements: **Node.js ≥ 20** and **PostgreSQL ≥ 15**.

Start services in this exact order (**1. Database → 2. Backend → 3. Frontend**):

```bash
# 1. Database — install & start PostgreSQL (or point backend/.env DATABASE_URL to your local Postgres)
npm run db:start

# 2. Backend — generate Prisma client, apply migrations, seed catalog, and start API (:4000)
npm --prefix backend run db:generate
npm --prefix backend run db:deploy
npm --prefix backend run db:seed
npm run dev:backend

# 3. Frontend — start Next.js storefront (:3000)
npm run dev:frontend
```

(Or run `npm run dev` to start Backend + Frontend together once PostgreSQL is running.)

Then open:

- Storefront: **http://localhost:3000**
- API: **http://localhost:4000/api**
- Admin: **http://localhost:3000/admin**

Sample accounts (development seed only):

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@cadencecycles.dev` | `Admin@12345` |
| Customer | `demo@cadencecycles.dev` | `Customer@12345` |

`npm run db:start` uses a real embedded PostgreSQL 17 binary and stores data in `.pgdata/`. To use your own PostgreSQL server instead, edit `backend/.env` → `DATABASE_URL` and skip `db:start`.

## Project structure

```
bicycle-ecommerce/
├── frontend/    Next.js 14 App Router storefront + admin (TypeScript, Tailwind)
├── backend/     Express REST API (TypeScript, Prisma, JWT, Razorpay)
├── database/    Prisma schema, migration, seed, schema documentation
├── docs/        architecture, API, database, setup, testing, deployment
└── scripts/     setup and local PostgreSQL helpers
```

## Documentation

- [Architecture](docs/architecture.md)
- [API documentation](docs/api-documentation.md)
- [Database design](docs/database-design.md)
- [Setup guide](docs/setup-guide.md)
- [Testing guide](docs/testing-guide.md)
- [Deployment guide](docs/deployment-guide.md)
- [Project status](PROJECT_STATUS.md)

## Integrations and credentials

The application runs fully without paid third-party credentials:

- **Payments:** Cash on Delivery works end-to-end. Razorpay UPI/card checkout is implemented but stays disabled until test/live keys are added to `backend/.env`. Orders are only marked paid after server-side signature/webhook verification — never from a client callback.
- **Images:** admin uploads use Cloudinary when configured, otherwise local disk (`backend/uploads`) is used.
- **Email:** transactional email uses SMTP when configured; otherwise the message is written to the server log (password-reset links are also returned in development).

Never commit real `.env` files, keys or customer data. See `.env.example` files for every variable.

## Testing

```bash
npm --prefix backend run test:run    # 24 API + domain tests
npm --prefix frontend test           # 16 frontend unit tests
npm run build                        # backend tsc + Next.js production build
```

Full details and the honest testing report are in [docs/testing-guide.md](docs/testing-guide.md).

## License

Sample project code provided for the shop owner. Replace all policy text, business details and sample catalog data before going live.
