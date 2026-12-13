# Orders

## `orders`

| Field | Type | Notes |
| --- | --- | --- |
| id | text | PK |
| userId | text | FK → users, **Restrict** (orders retained) |
| orderNumber | text | **unique** (`CAD-YYYYMM-XXXXXX`) |
| status | enum `OrderStatus` | default PENDING |
| paymentStatus | enum `PaymentStatus` | default PENDING |
| paymentMethod | enum `PaymentProvider` | RAZORPAY / COD |
| subtotal, discount, shippingCharge, taxAmount, total | Decimal(12,2) | server-calculated |
| currency | text | INR |
| couponCode | text? | code applied |
| shippingAddressSnapshot | json | immutable delivery address |
| billingAddressSnapshot | json? | usually equal to shipping |
| deliveryMethod | text | standard / express |
| customerNote | text? | buyer instructions |
| trackingNumber / carrier | text? | fulfilment |
| estimatedDeliveryAt | timestamp? | sample estimate |
| confirmedAt / shippedAt / deliveredAt / cancelledAt | timestamp? | milestones |
| cancellationReason | text? | |
| createdAt / updatedAt | timestamp | |

Indexes: `(userId, createdAt)`, `status`, `paymentStatus`, `createdAt`.

## `order_items`

Snapshots: `productId?` / `variantId?` (SetNull), `productNameSnapshot`,
`productSlugSnapshot`, `imageSnapshot`, `skuSnapshot`, `variantSnapshot`, `quantity`,
`unitPrice`, `totalPrice`. Cascade with the order. Historical accuracy is preserved when
catalog rows change or are archived.

## `order_events`

Append-only timeline: order id (cascade), status, human message, `createdBy`
(SYSTEM/CUSTOMER/WEBHOOK/admin id), timestamp. Rendered as the customer and admin timeline.

## Status transitions

| From | Allowed to |
| --- | --- |
| PENDING | CONFIRMED, CANCELLED |
| CONFIRMED | PROCESSING, CANCELLED |
| PROCESSING | SHIPPED, CANCELLED |
| SHIPPED | DELIVERED |
| DELIVERED | REFUNDED |
| CANCELLED | — |
| REFUNDED | — |

Enforced in `updateOrderStatus`. Cancellation restores stock and writes RETURN movements.
Marking a COD order DELIVERED sets paymentStatus PAID. Refunds are recorded only after the
provider (or explicit admin refund endpoint) confirms them.

## Numbering

`CAD-<year><month>-<6 random base32 chars>` with uniqueness retry. Not sequential, to avoid
disclosing order volume.

## Coupons

Orders store the applied code for reporting. Coupon `usedCount` increments in the order
transaction, and per-user limits count non-cancelled orders with that code.
