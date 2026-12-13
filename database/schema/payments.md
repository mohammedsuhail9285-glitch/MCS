# Payments & coupons

## `payments`

| Field | Type | Notes |
| --- | --- | --- |
| id | text | PK |
| orderId | text | FK → orders, cascade |
| provider | enum | RAZORPAY / COD |
| providerOrderId | text? | **unique** Razorpay order id |
| providerPaymentId | text? | **unique** Razorpay payment id |
| providerSignature | text? | signature received during verification |
| amount | Decimal(12,2) | captured order total |
| currency | text | INR |
| status | enum | PENDING, AUTHORIZED, PAID, FAILED, REFUNDED, PARTIALLY_REFUNDED |
| method | text? | card/upi/netbanking from provider |
| failureReason | text? | |
| rawPayload | json? | reserved for provider payloads |
| createdAt / updatedAt | timestamp | |

Indexes: orderId, status. Payment card data is never stored.

## Payment state machine (Razorpay)

```
PENDING → AUTHORIZED → PAID → REFUNDED
       ↘ FAILED
```

- Creation: backend creates a Razorpay order and stores `providerOrderId`.
- Verification: HMAC-SHA256 over `order_id|payment_id` with the key secret; only then
  payment → PAID, order → CONFIRMED.
- Webhooks: raw body + `X-Razorpay-Signature` verified with the webhook secret.
  `payment.captured`, `payment.authorized`, `payment.failed`, `refund.processed` handled.
- Idempotency: status is re-checked inside a transaction; duplicate events return success
  without creating duplicate records. Unique provider ids provide a second guard.
- Refunds: admin endpoint calls Razorpay, then marks payment/order REFUNDED and writes an
  event. Without credentials the action is refused rather than simulated.

## `coupons`

| Field | Type | Notes |
| --- | --- | --- |
| code | text | **unique**, uppercase |
| discountType | enum | PERCENTAGE / FIXED |
| discountValue | Decimal | ≤100 for percentage |
| minimumOrderValue | Decimal | default 0 |
| maximumDiscount | Decimal? | caps percentage discounts |
| usageLimit | int? | total redemptions |
| perUserLimit | int? | default 1 |
| usedCount | int | incremented transactionally |
| startsAt / expiresAt | timestamp? | validity window |
| isActive | boolean | manual switch |

Validation: active, date window, total usage, per-user usage, minimum order; discount is
capped, clamped to subtotal, and recalculated server-side when the order is created.
