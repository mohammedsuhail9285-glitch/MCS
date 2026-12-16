# Reviews, newsletter, contact & settings

## `reviews`

| Field | Type | Notes |
| --- | --- | --- |
| id | text | PK |
| userId | text | FK → users, cascade |
| productId | text | FK → products, cascade |
| orderId | text? | FK → orders, SetNull; used for verification |
| rating | int | 1–5 |
| title | text? | |
| comment | text | 10–1500 chars |
| isVerifiedPurchase | boolean | computed server-side |
| isApproved | boolean | default true; admin can unapprove |
| createdAt / updatedAt | timestamp | |

Unique `(userId, productId)` — one review per customer per bicycle. Index
`(productId, isApproved)`. Average and star distribution are aggregated in SQL, not stored
denormalised.

Verification: the service looks for a DELIVERED order belonging to the user that contains
the product. If found, `orderId` is attached and the badge is verified. Only reviews marked
approved appear publicly.

## `newsletter_subscriptions`

`email` unique, `isActive`, `subscribedAt`, `updatedAt`. Public subscribe upserts and
reactivates. Admin list is read-only in this version.

## `contact_messages`

`name`, `email`, `phone?`, `subject`, `message`, `status` (NEW/READ/RESOLVED), `createdAt`.
Public POST stores the message; admin can list and change status. No email is sent
automatically, which avoids spam amplification.

## `store_settings`

Key/value text table used for public store details and the announcement bar. Admin updates
are allow-listed to known keys. Keys: storeName, supportEmail, supportPhone, address, city,
state, postalCode, country, currency, announcement, social URLs.

## `audit_logs`

`userId?` (SetNull), `action` (`METHOD /path`), `entity`, `entityId?`, `metadata` JSON
(query only), `ip`, `createdAt`. Written by middleware after successful administrative
mutations; no request bodies are stored.
