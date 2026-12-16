# Testing guide

## Automated suites

### Backend — unit + integration (24 tests)

```bash
npm --prefix backend run test:run
# or only integration
npm --prefix backend run test:integration
```

Requires a running PostgreSQL with the schema migrated and the development seed applied
(the integration tests use seeded products/coupons and create isolated users).

Coverage:

- **Domain units:** slug generation/deduplication, money rounding/formatting, shipping
  rules, order number format, Razorpay payment signature HMAC and webhook raw-body
  signature verification (valid + tampered).
- **Auth:** registration, cookies, `/auth/me`, logout, wrong password, admin-role
  escalation attempt stripped to CUSTOMER.
- **Catalog:** health, product list, category filter, search, facets.
- **Cart/wishlist:** add, quantity validation (422 over schema max), stock conflict (409),
  wishlist idempotency and removal.
- **Coupons:** valid/invalid validation against the authenticated cart.
- **Order flow:** address creation, COD order with coupon, server-side total ignoring a
  tampered client `total`, inventory decrement, cart clearing, order history.
- **Admin:** login, dashboard, status transitions PROCESSING → SHIPPED → DELIVERED,
  access control (401 anonymous, 403 customer).
- **Reviews:** verified purchase after delivery, duplicate rejection, public review summary.
- **Admin CRUD:** category/product/variant/inventory movement creation, product update,
  deletion without order history, coupon uniqueness, dashboard/analytics/customers/settings,
  settings validation, public settings reflection.

Tests create uniquely named users/categories/products and clean them up in `afterAll`,
restoring inventory. They do not truncate the database, so local sample data is preserved.

### Frontend — unit (16 tests)

```bash
npm --prefix frontend test
```

Covers INR formatting, display helpers/status tones, login/register/address/review Zod
schemas (including password and postal-code rules).

### Typecheck and build

```bash
npm run typecheck
npm run build
```

The production build compiles the Express app and all 40 Next.js routes (static, SSG and
dynamic). Build-time server fetches fail gracefully if the API is offline.

## Browser / visual QA (executed)

A headless Chromium pass was run against the running app at:

- **Desktop 1440×1000:** home (hero, categories, product rails, editorial, footer),
  product listing with filters, product detail, categories, login, account profile,
  cart drawer, checkout, admin dashboard, admin orders and admin products.
- **Mobile 390×844 (DPR 2):** home, product listing, product detail.

No page-level JavaScript errors were observed. The only console entries were expected
`401` responses from `/auth/me` while signed out.

Observed and fixed during QA: bento category grid imbalance, category heading not
reflecting the active filter, alphabetical frame-size ordering, checkout defaulting to a
new address even when saved addresses existed, mobile card rating overflow, and button
height token.

To repeat manually with Playwright (optional):

```bash
npx playwright install chromium
# sign in as admin/customer, walk the journey below
```

## Manual end-to-end scenario

Use the development seed or your own data.

1. Open http://localhost:3000 and browse a category.
2. Open a bicycle, choose a size and colour, add to cart (sign in when prompted).
3. Open the cart drawer, change quantity, open checkout.
4. Select a saved address (or add one), choose delivery, apply `WELCOME10`.
5. Choose **Cash on Delivery** and place the order — confirm the total shown matches the
   cart minus discount plus shipping.
6. Open **Account → Orders → order** and confirm the timeline and items.
7. Sign in as the admin, open **Admin → Orders**, progress the order to PROCESSING, add
   tracking, SHIPPED, then DELIVERED.
8. As the customer, open the product and submit a review — it should show **Verified
   purchase**.
9. In **Admin → Inventory**, adjust stock and confirm a movement is recorded.
10. In **Admin → Coupons**, create a coupon; try it at checkout; confirm usage limits.
11. In **Admin → Settings**, update the announcement and verify it appears in the header.

### Online payment test (requires owner credentials)

1. Add Razorpay **test** keys and webhook secret to `backend/.env`; restart the API.
2. Choose **Pay online** at checkout; complete a Razorpay test payment.
3. Confirm the backend verifies the signature and marks the order CONFIRMED/PAID.
4. In the Razorpay dashboard, send a test webhook to
   `https://your-domain/api/payments/webhook/razorpay` and confirm a `200` response.
5. Replay the same webhook and confirm it is idempotent.

This step was **not executed** in this build because no real test keys were provided.

## Honest test report

| Item | Status |
| --- | --- |
| Backend tests | 24/24 passed |
| Frontend tests | 16/16 passed |
| TypeScript | Passed both packages |
| Production build | Passed (40 routes) |
| Visual QA | Passed desktop + mobile |
| COD purchase + admin fulfilment | Passed (automated integration) |
| Razorpay test payment | Not executed — credentials blocked |
| SMTP/Cloudinary live | Not executed — credentials blocked; fallbacks verified by code path only |

## Resetting test data

If a test run is interrupted, remove test artefacts by email prefix
`%@test.local` and restore stock via the admin inventory screen. Or rebuild the dev data:

```bash
npm --prefix backend run db:reset
```

Never run `db:reset` against production.
