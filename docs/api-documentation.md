# API Documentation

Base URL (direct): `http://localhost:4000/api`
Via the storefront proxy: `/api`

All responses use one envelope:

```json
{ "success": true, "message": "Products fetched successfully", "data": [], "meta": { "page": 1, "limit": 12, "total": 18, "totalPages": 2 } }
```

```json
{ "success": false, "message": "Validation failed", "errors": [{ "path": "email", "message": "Enter a valid email address" }] }
```

## Authentication

Cookies are HTTP-only and set by the API:

- `cadence_access` — JWT, 15 minutes
- `cadence_refresh` — random token, 7 days, rotated on refresh

Bearer tokens are also accepted: `Authorization: Bearer <access token>`.
Protected routes return `401` when unauthenticated, `403` for insufficient role.
Browser clients should send `credentials: "include"` (the frontend wrapper does).

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| POST | `/auth/register` | public | Create CUSTOMER account, set cookies |
| POST | `/auth/login` | public | Login, set cookies |
| POST | `/auth/refresh` | cookie | Rotate refresh token, new cookies |
| POST | `/auth/logout` | public | Revoke refresh token, clear cookies |
| GET | `/auth/me` | user | Current user |
| POST | `/auth/forgot-password` | public | Send reset email (generic response) |
| POST | `/auth/reset-password` | public | Consume reset token |
| POST | `/auth/change-password` | user | Change password, revoke sessions |

Rate limit: 30 auth requests / 15 minutes / IP (disabled in test env).

## Products

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| GET | `/products` | public | List with filters, sort, pagination |
| GET | `/products/facets` | public | Available filter values and price range |
| GET | `/products/suggestions?q=` | public | Up to 6 search suggestions |
| GET | `/products/:slug` | public | Detail + reviews + summary + related |
| GET | `/admin/products` | admin | Admin list (`search`, `status`, `category`, pagination) |
| POST | `/admin/products` | admin | Create product with images/variants/stock |
| POST | `/admin/products/upload` | admin | Multipart `images` (max 8, 5 MB each) |
| GET | `/admin/products/:id` | admin | Admin detail |
| PATCH | `/admin/products/:id` | admin | Update fields/images/variants |
| DELETE | `/admin/products/:id` | admin | Delete, or archive if order history exists |

Query parameters for `GET /products`:

`page`, `limit` (≤60), `category` (slug), `brand`, `material`, `wheelSize`, `brakeType`,
`suspensionType`, `gearCount`, `minPrice`, `maxPrice`, `availability=in-stock|out-of-stock`,
`search`, `ids`, `featured=true`, `newArrival=true`, `bestseller=true`,
`sort=newest|oldest|price-asc|price-desc|popular|rating`.

Multi-value filters accept comma-separated values. Prices are recalculated per variant on
detail/cart responses; list `priceFrom` is the lowest active variant price.

## Categories

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| GET | `/categories` | public | Active categories with product counts |
| GET | `/categories/:slug` | public | Category with featured products |
| GET | `/admin/categories` | admin | Include inactive categories |
| POST | `/admin/categories` | admin | Create |
| PATCH | `/admin/categories/:id` | admin | Update |
| DELETE | `/admin/categories/:id` | admin | Delete only if no products |

## Cart

All require a signed-in user. Totals are always server-calculated.

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/cart` | Cart with items, unit/line totals, stock |
| POST | `/cart/items` | `{ variantId, quantity }` (1–10) |
| PATCH | `/cart/items/:itemId` | `{ quantity }` (0 removes, max 10, stock-checked) |
| DELETE | `/cart/items/:itemId` | Remove line |
| DELETE | `/cart` | Clear cart |

## Wishlist

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/wishlist` | Saved products with full card data |
| GET | `/wishlist/count` | Item count |
| POST | `/wishlist/items` | `{ productId }`, idempotent |
| DELETE | `/wishlist/items/:productId` | Remove |
| POST | `/wishlist/items/:productId/move-to-cart` | `{ variantId, quantity }` |

## Addresses

`GET /addresses`, `POST /addresses`, `PATCH /addresses/:id`, `DELETE /addresses/:id`,
`POST /addresses/:id/default` — all authenticated and ownership-checked.

## Coupons

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| POST | `/coupons/validate` | optional | `{ code, subtotal? }`; authenticated uses cart subtotal |
| GET | `/admin/coupons` | admin | List |
| POST | `/admin/coupons` | admin | Create |
| PATCH | `/admin/coupons/:id` | admin | Update |
| DELETE | `/admin/coupons/:id` | admin | Delete |

Validation checks active flag, start/expiry, usage limits, per-user limit, minimum order,
caps percentage discounts, and clamps to subtotal.

## Orders

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| POST | `/orders` | user | Create order from cart or explicit items |
| GET | `/orders` | user | Own order history (paginated) |
| GET | `/orders/checkout-summary` | user | Cart + shipping quote for checkout |
| GET | `/orders/:id` | user | Own order detail |
| POST | `/orders/:id/cancel` | user | Cancel before dispatch; restores stock |
| GET | `/admin/orders` | admin | All orders with filters |
| GET | `/admin/orders/:id` | admin | Admin order detail with customer |
| PATCH | `/admin/orders/:id/status` | admin | Status transition + event |
| PATCH | `/admin/orders/:id/tracking` | admin | Carrier/tracking/ETA |
| POST | `/admin/orders/:id/refund` | admin | Full Razorpay refund |

Create order body:

```json
{
  "addressId": "addr_id",
  "deliveryMethod": "standard",
  "paymentMethod": "cod",
  "couponCode": "WELCOME10",
  "customerNote": "Call before delivery",
  "items": [{ "variantId": "variant_id", "quantity": 1 }]
}
```

Either `addressId` or a `shippingAddress` object is required. `items` is optional; without
it the authenticated cart is used. Client-supplied totals are ignored.

Status flow (enforced server-side):

```
PENDING → CONFIRMED → PROCESSING → SHIPPED → DELIVERED → REFUNDED
   └──────────┴───────────┴──────────► CANCELLED
```

## Payments

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| GET | `/payments/config` | public | `{ onlineEnabled, codEnabled, keyId }` |
| POST | `/payments/razorpay/order` | user | `{ orderId }` → checkout data |
| POST | `/payments/razorpay/verify` | user | Verify signature and confirm order |
| POST | `/payments/webhook/razorpay` | signature | Raw-body webhook (capture/fail/refund) |

Online payment is rejected with `503` when Razorpay keys are absent — no fake success.

## Reviews

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| GET | `/reviews/product/:productId` | public | Approved reviews + rating distribution |
| POST | `/reviews` | user | `{ productId, rating, title?, comment }` |
| PATCH | `/reviews/:id` | owner | Edit own review |
| DELETE | `/reviews/:id` | owner | Delete own review |
| GET | `/admin/reviews` | admin | Moderation list |
| PATCH | `/admin/reviews/:id/moderate` | admin | `{ isApproved }` |
| DELETE | `/admin/reviews/:id` | admin | Remove |

One review per user and product. `isVerifiedPurchase` is computed from a DELIVERED order.

## Admin operations

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/admin/dashboard` | Revenue, orders, customers, products, low stock, recent orders, trend, best sellers |
| GET | `/admin/analytics` | 12-month sales, category revenue, top products, status mix, customer growth |
| GET | `/admin/customers` | Searchable customer list with order count/spend |
| GET | `/admin/customers/:id` | Customer detail with addresses/orders |
| PATCH | `/admin/customers/:id` | Enable/disable customer |
| GET | `/admin/inventory` | Stock with `lowStock`/`outOfStock`/search |
| GET | `/admin/inventory/movements` | Movement history |
| PATCH | `/admin/inventory/:variantId/stock` | `{ change, reason, note }` |
| GET/PATCH | `/admin/settings` | Store settings |
| GET | `/admin/contact-messages` | Contact inbox |
| PATCH | `/admin/contact-messages/:id` | `NEW` / `READ` / `RESOLVED` |
| GET | `/admin/newsletter` | Subscribers |
| GET | `/admin/audit-logs` | Administrative audit trail |

Every `/api/admin` mutation is recorded by middleware after a successful response.

## Misc public endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/shipping/quote` | Delivery charge/ETA for subtotal + method |
| POST | `/newsletter` | `{ email }` |
| POST | `/contact` | `{ name, email, phone?, subject, message }` |
| GET | `/store/public` | Public store settings map |
| GET | `/health` | API + database health |

## Error responses

| Status | Meaning |
| --- | --- |
| 400 | Bad request, invalid coupon, invalid status transition |
| 401 | Missing/expired session |
| 403 | Not an administrator / not the owner / disallowed origin |
| 404 | Resource not found |
| 409 | Duplicate email/code/SKU, insufficient stock, duplicate review |
| 422 | Zod validation failure (field details in `errors`) |
| 429 | Rate limit exceeded |
| 500 | Unexpected server error (details logged, not leaked) |
| 502/503 | Payment provider failure / integration not configured |
