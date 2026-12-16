# Database design

PostgreSQL 15+ · Prisma ORM · schema at `database/prisma/schema.prisma`.

## Entity relationship overview

```mermaid
erDiagram
  USER ||--o{ ADDRESS : has
  USER ||--o| CART : owns
  USER ||--o| WISHLIST : owns
  USER ||--o{ ORDER : places
  USER ||--o{ REVIEW : writes
  USER ||--o{ REFRESH_TOKEN : holds
  USER ||--o{ PASSWORD_RESET_TOKEN : requests
  USER ||--o{ AUDIT_LOG : performs

  CATEGORY ||--o{ PRODUCT : contains
  PRODUCT ||--o{ PRODUCT_IMAGE : has
  PRODUCT ||--o{ PRODUCT_VARIANT : has
  PRODUCT ||--o{ REVIEW : receives
  PRODUCT ||--o{ WISHLIST_ITEM : saved_as
  PRODUCT ||--o{ ORDER_ITEM : referenced_by
  PRODUCT_VARIANT ||--|| INVENTORY : tracks
  PRODUCT_VARIANT ||--o{ INVENTORY_MOVEMENT : changes
  PRODUCT_VARIANT ||--o{ CART_ITEM : in
  PRODUCT_VARIANT ||--o{ ORDER_ITEM : sold_as

  CART ||--o{ CART_ITEM : contains
  WISHLIST ||--o{ WISHLIST_ITEM : contains

  ORDER ||--o{ ORDER_ITEM : contains
  ORDER ||--o{ PAYMENT : has
  ORDER ||--o{ ORDER_EVENT : timeline
  ORDER ||--o{ REVIEW : verifies

  COUPON }o--o{ ORDER : applied_to
  ORDER }o--o{ INVENTORY_MOVEMENT : reference
```

## Design conventions

- **IDs:** CUID strings (`@default(cuid())`) — safe in URLs, non-sequential.
- **Money:** `Decimal(12,2)` in PostgreSQL; converted to numbers only at the API boundary.
  Never floats.
- **Timestamps:** `createdAt` / `updatedAt` with `@updatedAt`; order milestones stored
  separately (`confirmedAt`, `shippedAt`, ...).
- **Naming:** Prisma models are singular PascalCase; tables are snake_case plural via
  `@@map`.
- **Deletion rules:**
  - User-owned session/address/cart/wishlist rows: `Cascade`.
  - Product images/variants/inventory/movements: `Cascade`.
  - Orders reference users with `Restrict` (orders must be retained/archived, not orphaned).
  - Order items keep nullable product/variant references with `SetNull` to preserve history.
  - Category deletion is `Restrict` while products exist.
- **Snapshots:** orders store address, product name, SKU, variant label, image and price
  snapshots so later catalog changes do not rewrite history.
- **Sensitive data:** only bcrypt password hashes and payment provider references are
  stored. No card numbers, CVV, raw tokens (refresh/reset tokens are SHA-256 hashed).

## Tables

| Table | Purpose | Key constraints / indexes |
| --- | --- | --- |
| `users` | Accounts and roles | `email` unique; indexes on `role`, `createdAt` |
| `addresses` | Saved delivery addresses | FK user cascade; index `userId` |
| `refresh_tokens` | Rotating refresh sessions | `tokenHash` unique; indexes user, expiry |
| `password_reset_tokens` | One-hour reset links | `tokenHash` unique; index user |
| `categories` | Bicycle collections | `name`, `slug` unique; index active |
| `products` | Bicycle listings | `slug`, `sku` unique; indexes category, brand, price, active+flags |
| `product_images` | Ordered gallery images | FK product cascade; index product |
| `product_variants` | Size/colour/SKU combinations | `sku` unique; `(productId,size,color)` unique |
| `inventory` | Stock per variant | `variantId` unique; index quantity |
| `inventory_movements` | Auditable stock ledger | indexes variant+date, reference |
| `carts` | One cart per user | `userId` unique |
| `cart_items` | Cart lines | `(cartId,variantId)` unique |
| `wishlists` | One wishlist per user | `userId` unique |
| `wishlist_items` | Saved products | `(wishlistId,productId)` unique |
| `orders` | Order header + snapshots | `orderNumber` unique; indexes user+date, status, paymentStatus, date |
| `order_items` | Historical line items | FK order cascade; indexes order |
| `order_events` | Status timeline | index order+date |
| `payments` | Provider transactions | `providerOrderId`, `providerPaymentId` unique when present |
| `coupons` | Discount rules | `code` unique; index active+expiry |
| `reviews` | Product ratings | `(userId,productId)` unique; index product+approved |
| `newsletter_subscriptions` | Email opt-ins | `email` unique |
| `contact_messages` | Contact inbox | index status+date |
| `store_settings` | Key/value store config | `key` primary key |
| `audit_logs` | Admin action trail | indexes user+date, entity+id |

## Enums

`Role`, `OrderStatus`, `PaymentStatus`, `PaymentProvider`, `DiscountType`,
`InventoryReason`, `ContactStatus`. Values are validated by PostgreSQL, not just Zod.

## Order pricing model

```
unitPrice = product.price + variant.priceAdjustment
subtotal  = Σ(unitPrice × quantity)
discount  = coupon evaluation (percentage/fixed, capped, clamped to subtotal)
shipping  = standard: 0 if subtotal ≥ 4999 else 499; express: 999
total     = subtotal − discount + shipping + tax (tax currently 0)
```

All values are stored on the order at creation. Client-supplied totals are never used.

## Stock model

`inventory.quantity` is the on-hand count, `reservedQuantity` is reserved for future
reservation workflows and currently remains 0. Available stock is
`quantity − reservedQuantity`, clamped at zero in API responses.

Checkout decrements stock with a single conditional SQL update inside a Serializable
transaction, so two simultaneous buyers cannot oversell the same unit. Cancellation
increments stock and writes a `RETURN` movement.

## Migrations and seed

```bash
# from the repository root
npm run db:start                                  # optional embedded PostgreSQL 17
npm --prefix backend run db:migrate               # create/apply development migration
npm --prefix backend run db:deploy                # apply committed migrations (prod)
npm --prefix backend run db:seed                  # deterministic sample data
npm --prefix backend run db:reset                 # drop, migrate, seed (development only)
npm --prefix backend run db:studio                # Prisma Studio
```

Migration history lives in `database/prisma/migrations/` and is committed. Never edit an
applied migration; create a new one. The seed refuses to run in production unless
`FORCE_SEED=1` is explicitly set.

## Seed contents

- 6 categories, 18 bicycles, 50+ variants, inventory + opening movements.
- Admin, demo customer, 4 reviewer accounts, saved addresses, wishlist.
- 3 sample coupons, 5 sample orders across statuses, 5 approved reviews (one verified).
- Store settings and a newsletter subscriber.

All values are clearly sample data. See `database/README.md` for credentials.
