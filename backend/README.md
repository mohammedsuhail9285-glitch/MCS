# Cadence API

Express + TypeScript + Prisma + PostgreSQL REST API.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | tsx watch server on :4000 |
| `npm run build` | generate Prisma client + compile to `dist/` |
| `npm start` | run compiled server |
| `npm run typecheck` / `lint` | TypeScript check |
| `npm run db:generate` | generate client from `../database/prisma/schema.prisma` |
| `npm run db:migrate` | development migration |
| `npm run db:deploy` | production migration |
| `npm run db:seed` | run the deterministic seed |
| `npm run db:reset` | drop + migrate + seed |
| `npm run db:studio` | Prisma Studio |
| `npm run admin:create` | securely create/promote an ADMIN |
| `npm test` | vitest watch |
| `npm run test:run` | vitest once |
| `npm run test:integration` | integration tests only |

## Layout

```
src/
├── app.ts / server.ts
├── config/           env validation, Prisma, constants
├── middleware/       auth, validate, errors, rate limit, CSRF, audit, upload
├── modules/
│   ├── auth/ users/ addresses/
│   ├── products/ categories/ inventory/
│   ├── cart/ wishlist/
│   ├── orders/ payments/ coupons/ shipping/
│   ├── reviews/
│   └── admin/
├── repositories/     reusable product query shapes
├── integrations/     razorpay, cloudinary, email
├── validators/       Zod schemas
├── utils/            tokens, password, money, slugs, pagination
└── types/            Express request augmentation
```

## Conventions

- Controllers are thin; services own business rules; repositories own reusable queries.
- Every response is `{ success, message, data, meta? }` or
  `{ success: false, message, errors }`.
- Zod validates body/query/params. Prisma handles parameterisation; no raw SQL is used for
  user input.
- Money is `Prisma.Decimal` in the database and numbers at the API boundary.
- Mutations that touch stock/orders run in transactions; order creation uses Serializable
  isolation and conditional stock decrements.
- Never trust client totals, roles, prices or payment callbacks.

## Security

HTTP-only cookies, short-lived JWT access tokens, rotating hashed refresh tokens, bcrypt,
role guards, Helmet, CORS allowlist, origin CSRF guard, rate limiting, upload validation,
Razorpay signature/webhook verification, audit logs and redacted request logging.

See `../docs/api-documentation.md`, `../docs/architecture.md` and the root README.
