# Architecture

## Overview

Cadence Cycles is a three-tier application with clearly separated responsibilities:

```
Browser
  │  HTTPS
  ▼
Next.js 14 (frontend, :3000)
  │  /api/* and /uploads/* rewrites (same-origin)
  ▼
Express API (backend, :4000)
  │  Prisma
  ▼
PostgreSQL (database, :5432/:5433)
```

- **frontend/** owns rendering, routing, accessibility, SEO and client state.
- **backend/** owns business rules, authentication, authorisation, pricing, stock,
  payments and persistence.
- **database/** owns the schema, migration history, seed data and data documentation.

The browser never talks to PostgreSQL, and never receives a server secret. All prices,
discounts, shipping charges and stock decisions are recalculated on the server.

## Why the Next.js rewrite proxy

`frontend/next.config.mjs` proxies `/api/*` and `/uploads/*` to the backend. This keeps
requests first-party from the browser's perspective:

- HTTP-only auth cookies are same-origin (no cross-site cookie problems).
- No CORS configuration is required in production for the storefront.
- A reverse proxy can expose only the Next.js origin publicly if desired.
- The backend still enables a CORS allowlist for direct API clients and development.

Set `API_URL` (server-side, build/runtime) for the proxy target and
`NEXT_PUBLIC_SITE_URL` for canonical URLs. Browser code calls relative paths only.

## Request lifecycle

1. A React page or hook calls `src/lib/api.ts`.
2. The wrapper sends `credentials: "include"`, JSON bodies where appropriate and
   parses the standard envelope `{ success, message, data, meta? }`.
3. On `401`, the wrapper calls `POST /api/auth/refresh` once and retries the request.
4. Express applies Helmet, CORS, request logging, JSON parsing, cookie parsing,
   origin guard, rate limiting, then the module router.
5. `authenticate` verifies the access JWT; `requireAdmin` checks the ADMIN role.
6. Zod validates params/query/body; controllers call services.
7. Services use Prisma inside transactions where correctness matters.
8. Errors flow to a single handler that maps ApiError/Zod/Prisma errors to consistent
   JSON and appropriate status codes.

## Authentication design

- Passwords hashed with **bcrypt** (12 rounds).
- **Access token:** JWT, 15 minutes, stored in an HTTP-only, SameSite=Lax cookie
  (`cadence_access`), also accepted as `Authorization: Bearer`.
- **Refresh token:** 48 random bytes, stored **hashed** in `refresh_tokens`, sent in an
  HTTP-only cookie (`cadence_refresh`), 7-day expiry.
- Refresh performs **rotation**: the old token is revoked and a new one issued. Reuse of
  a revoked token fails.
- Logout revokes the refresh token and clears both cookies.
- Password reset revokes all refresh tokens.
- Roles are `CUSTOMER` and `ADMIN`. Public registration always creates CUSTOMER;
  the role field is stripped by Zod. Administrators are created with
  `npm --prefix backend run admin:create` or by the seed in development.
- CSRF: SameSite=Lax + an origin allowlist middleware for non-GET requests. JSON-only
  bodies mean simple cross-site forms cannot perform mutations.

## Backend module structure

```
src/
├── app.ts                 Express app (middleware, routers, error handling)
├── server.ts              HTTP listener + graceful shutdown
├── config/                env validation, Prisma client, constants
├── middleware/            auth, validation, errors, rate limit, CSRF, audit
├── routes/                /api router composition
├── modules/<domain>/      controller + service + routes
├── repositories/          reusable product queries
├── integrations/          Razorpay, Cloudinary, email, upload
├── validators/            Zod request schemas
├── utils/                 tokens, password, money, pagination, slugs
└── types/                 Express request augmentation
```

Controllers stay thin. Services hold business rules. Repositories encapsulate reusable
query shapes. Integrations are isolated so providers can be replaced.

## Order and inventory correctness

Order creation runs in a **Serializable** Prisma transaction:

1. Resolve lines from the authenticated user's cart or an explicit buy-now payload.
2. Re-fetch variants, products and inventory from PostgreSQL.
3. Recalculate unit price, subtotal, coupon discount and shipping (ignore client totals).
4. Create the order, items, snapshot address, payment record and first event.
5. Atomically decrement inventory with
   `UPDATE inventory SET quantity = quantity - n WHERE variantId = ? AND quantity >= n`.
   If any line fails, the transaction rolls back — preventing overselling.
6. Record `InventoryMovement` rows, increment coupon usage, clear the cart.

Snapshots (`shippingAddressSnapshot`, `productNameSnapshot`, `unitPrice`, etc.) keep
historical orders accurate after products or addresses change.

Cancellation restores stock inside a transaction and records RETURN movements. If a
captured Razorpay payment exists and credentials are configured, an automatic refund is
attempted; otherwise the order is cancelled but the payment remains paid, flagged for
manual refund.

## Payments

- **COD:** order is `CONFIRMED`, payment `PENDING` until delivery (then `PAID`).
- **Razorpay:** order starts `PENDING`; the backend creates a Razorpay order; checkout
  opens Razorpay's hosted UI. The callback is **not trusted**.
- Verification recomputes `HMAC_SHA256(order_id|payment_id, key_secret)` on the server
  and only then marks payment `PAID` and order `CONFIRMED`.
- Webhooks are verified over the **raw body** with `RAZORPAY_WEBHOOK_SECRET`.
- Verification/webhook handlers are idempotent: a second delivery checks current state
  and returns success without double-processing.

## Frontend architecture

- **App Router** with a `(store)` route group that renders header/footer, and a separate
  `/admin` area with its own shell and guard.
- **Server Components** fetch public data for SEO on the homepage, categories and product
  pages using `serverFetch` (revalidation; graceful `null` on API failure).
- **Client Components** handle interactivity and authenticated data with
  **TanStack Query**. Query keys are domain-based (`me`, `cart`, `wishlist`, `orders`,
  `admin-*`).
- **Zustand** stores UI state (drawers, overlays) and the persisted comparison list.
- **React Hook Form + Zod** validate every form, mirrored by backend validation.
- **Tailwind CSS** implements a small design system (ink/paper/lime/flame palette,
  Space Grotesk display + Inter body, card/button/input patterns, focus states,
  empty/loading/error states).
- Images are local, optimised through `next/image`; uploaded/Cloudinary images are
  supported through remote patterns and the uploads proxy.

## SEO and performance

- Per-page metadata, canonical URLs, Open Graph/Twitter cards.
- JSON-LD `Store`, `Product`, `AggregateRating` and `BreadcrumbList` schemas.
- `sitemap.xml`, `robots.txt`, web manifest.
- Static rendering where possible with time-based revalidation; dynamic rendering for
  product detail and admin pages.
- Pagination and server-side filtering avoid downloading the whole catalog.
- Indexes on product category/brand/price/flags, order status/date, inventory quantity.

## Security summary

See `docs/deployment-guide.md` for the production checklist. Implemented measures:
bcrypt, rotating refresh tokens, HTTP-only cookies, origin guard, Helmet, CORS
allowlist, rate limits, Zod validation, Prisma parameterisation, upload type/size limits,
payment signature and webhook verification, audit logging, secret redaction, safe error
messages, and `.env.example`-only configuration.
