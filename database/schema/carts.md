# Carts & wishlists

## `carts`

| Field | Type | Notes |
| --- | --- | --- |
| id | text | PK |
| userId | text | **unique** FK → users, cascade |
| createdAt / updatedAt | timestamp | |

Exactly one persistent cart per customer. Created on registration and lazily if missing.

## `cart_items`

| Field | Type | Notes |
| --- | --- | --- |
| id | text | PK |
| cartId | text | FK → carts, cascade |
| variantId | text | FK → product_variants, cascade |
| quantity | int | 1–10 enforced by API |
| createdAt / updatedAt | timestamp | |

Unique `(cartId, variantId)`. Adding an existing variant increments quantity, capped by
available stock.

## Cart API behaviour

- `GET /cart` returns items with product/variant context, unit price, line total, stock and
  availability, plus `subtotal` and `itemCount` — all computed server-side.
- Add/update validates variant/product active state and current stock, returning `409` when
  the requested quantity exceeds availability.
- Checking out clears the cart in the same transaction that creates the order.
- Deleting a variant cascades its cart rows; the cart response marks unavailable items so
  the UI can prompt removal.

## `wishlists` / `wishlist_items`

`wishlists` has a unique `userId`; `wishlist_items` links `wishlistId` + `productId` with a
unique pair and cascade deletion. Adding is idempotent. The wishlist stores product-level
saves (not variants); moving to cart requires a variant selection. Removing a product or
user cascades cleanly.

Seed data gives the demo customer two saved bicycles.
