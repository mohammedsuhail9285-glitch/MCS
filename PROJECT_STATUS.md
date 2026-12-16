# PROJECT STATUS — Cadence Cycles

Last updated: after Phase 10 (testing) and Phase 11 (documentation).

## Current phase

All eleven phases are implemented. The complete COD purchase journey and the admin
workflow are covered by automated integration tests. Live Razorpay, Cloudinary and
SMTP connectivity remain **BLOCKED on owner credentials** — the integrations are
implemented and documented but have not been exercised against the real providers.

## Completed / tested features

### Storefront — IMPLEMENTED, TESTED (build + visual QA)

- Homepage with announcement bar, mega-menu navigation, hero, categories, bestsellers,
  new arrivals, featured builds, editorial sections, sample testimonials, newsletter.
- Product listing with category/brand/price/material/wheel/gear/brake/suspension/
  availability filters, sorting, pagination, active filter chips, empty states.
- Product detail with gallery, size/colour variants, stock awareness, quantity,
  add-to-cart, buy now, wishlist, comparison, delivery estimate, reviews, related bikes.
- Search with debounced suggestions and full results page.
- Compare table (up to 4 bicycles, persisted in local storage).
- Wishlist with server persistence and move-to-cart.
- Cart drawer and cart page with quantity controls, stock limits and server totals.
- Multi-step checkout with saved/new address, delivery methods, coupon validation,
  COD, Razorpay checkout initialisation, and order confirmation.
- Customer auth pages (login, register, forgot/reset password), profile, addresses,
  order history, order detail, cancellation, payment retry.
- About, contact, FAQ, privacy, terms, shipping and returns pages.
- Responsive layouts verified at 1440px and 390px in a headless browser.

### Backend — IMPLEMENTED, TESTED

- Auth: register/login/logout/refresh/me, forgot/reset/change password, bcrypt hashing,
  15-minute access JWT, rotating hashed refresh tokens, HTTP-only cookies, role checks.
- Products, categories, variants, images, search, filters, facets, sorting, pagination.
- Cart, wishlist, addresses, coupons, shipping quotes, newsletter, contact.
- Orders: server-side pricing, stock validation and atomic decrement, coupon re-check,
  address snapshots, order snapshots, events, cancellation with stock restore.
- Payments: Razorpay order creation, HMAC signature verification, idempotent verification,
  signed webhook handling, refunds; COD path fully working.
- Reviews: only one per user/product, verified-purchase detection from delivered orders,
  moderation.
- Admin: dashboard, analytics, products, categories, inventory + movements, orders +
  status transitions + tracking + refunds, customers, reviews, coupons, settings,
  contact inbox, newsletter, audit log.
- Security: Helmet, CORS allowlist, origin CSRF guard, rate limiting, input validation,
  Prisma parameterised queries, upload MIME/size validation, secret redaction in logs.

### Database — IMPLEMENTED, TESTED

- PostgreSQL schema with 26 tables, enums, foreign keys, unique constraints, indexes.
- Initial migration committed under `database/prisma/migrations/`.
- Seed: 6 categories, 18 bicycles, 50+ variants, inventory, 3 coupons, 5 customers,
  5 sample orders, reviews, wishlist, newsletter, settings.
- Relationships, unique constraints and transaction/rollback behaviour exercised by tests.

### Documentation — IMPLEMENTED

Architecture, API reference, database design, setup, testing and deployment guides,
plus per-domain schema notes and READMEs for each folder.

## Test results (executed)

| Suite | Command | Result |
| --- | --- | --- |
| Backend unit + integration | `npm --prefix backend run test:run` | **24 passed / 24** |
| Frontend unit | `npm --prefix frontend test` | **16 passed / 16** |
| Backend typecheck | `npm --prefix backend run typecheck` | Passed |
| Frontend typecheck | `npm --prefix frontend run typecheck` | Passed |
| Production build | `npm run build` | Passed (40 routes) |
| Browser visual QA | Playwright screenshots (desktop + mobile) | Passed; storefront, checkout and admin render correctly |
| Full COD purchase journey | Integration test | Passed (register → address → cart → coupon → order → admin status flow → delivered → verified review) |
| Razorpay live/test payment | Not executed | **BLOCKED** — no real Razorpay test keys supplied |
| Cloudinary upload | Not executed | **BLOCKED** — no Cloudinary credentials; local-disk fallback used |
| SMTP delivery | Not executed | **BLOCKED** — no SMTP credentials; log transport used |
| Playwright end-to-end payment | Not executed | Blocked by Razorpay credentials; COD journey is covered by API tests |

## Known limitations / honest notes

- Online payment cannot be completed without valid Razorpay keys. The UI disables the
  option and explains why; it never fakes a successful payment.
- Paid-order refunds require Razorpay credentials. Without them, cancellation leaves the
  payment status unchanged and the order notes that a manual refund is required.
- Pending online orders hold stock until cancelled by the customer or admin; there is no
  timed reservation-release worker in this version.
- Email and Cloudinary have functional fallbacks, but real provider delivery is untested.
- Shipping timelines, store details, policies and sample reviews are placeholders and
  must be replaced by the owner.
- Single currency (INR) and a flat shipping rule set are intentional scope choices.
- No guest checkout: carts and wishlists require an account (documented design choice).

## Missing credentials (owner action required)

| Integration | Variables |
| --- | --- |
| Razorpay | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` |
| Cloudinary | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| SMTP | `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASSWORD`, `EMAIL_FROM` |
| Production secrets | Strong `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, real `DATABASE_URL` |

## Next tasks for the owner

1. Replace sample catalog, reviews, testimonials and policy text with real content.
2. Configure Razorpay test keys and run a real test payment + webhook.
3. Configure Cloudinary and upload real product photography.
4. Configure SMTP/marketing email and verify deliverability.
5. Rotate development secrets, enable HTTPS, set `COOKIE_SECURE=true`.
6. Add real store address, support channels and shipping/return terms.
7. Deploy per `docs/deployment-guide.md` and enable database backups/monitoring.
