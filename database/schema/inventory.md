# Inventory

## `inventory`

One row per product variant.

| Field | Type | Notes |
| --- | --- | --- |
| id | text | PK |
| variantId | text | **unique** FK → product_variants, cascade |
| quantity | int | on-hand stock, default 0 |
| reservedQuantity | int | reserved for future timed reservations; currently 0 |
| lowStockThreshold | int | default 3 (used by admin lists) |
| updatedAt | timestamp | |

Available stock is `max(0, quantity − reservedQuantity)` in API responses.

## `inventory_movements`

Append-only ledger.

| Field | Type | Notes |
| --- | --- | --- |
| id | text | PK |
| variantId | text | FK → product_variants, cascade |
| changeAmount | int | positive = in, negative = out |
| reason | enum | RESTOCK, SALE, RETURN, ADJUSTMENT, RESERVATION, RELEASE |
| referenceId | text? | order id or admin id |
| note | text? | human explanation |
| createdAt | timestamp | |

Indexes: `(variantId, createdAt)`, `referenceId`.

## Concurrency

Checkout runs in a Serializable transaction and decrements with a conditional update:

```sql
UPDATE inventory
SET quantity = quantity - $qty
WHERE "variantId" = $id AND quantity >= $qty;
```

If `count = 0`, the transaction aborts and the customer sees an out-of-stock conflict.
This prevents overselling under concurrent purchases without holding a row lock across the
whole request.

## Admin operations

- `GET /admin/inventory` — stock list, filters for low stock / out of stock / search.
- `PATCH /admin/inventory/:variantId/stock` — signed change + reason + optional note;
  rejects changes that would make stock negative and writes a movement.
- `GET /admin/inventory/movements` — ledger with product/variant context.

Product edits that alter variant stock also write `ADJUSTMENT` movements. Initial seed
stock writes `RESTOCK` movements. Cancellations write `RETURN` movements.
