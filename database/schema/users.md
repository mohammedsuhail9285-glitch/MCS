# Users & addresses

## `users`

| Column | Type | Notes |
| --- | --- | --- |
| id | text (cuid) | PK |
| name | text | 2–80 chars (API) |
| email | text | **unique**, lowercased at API boundary |
| passwordHash | text | bcrypt, 12 rounds; never returned by the API |
| phone | text? | optional |
| role | enum `Role` | `CUSTOMER` (default) / `ADMIN` |
| emailVerified | boolean | default false (verification workflow reserved) |
| isActive | boolean | default true; disabling blocks login |
| lastLoginAt | timestamp? | set on successful login |
| createdAt / updatedAt | timestamp | |

Indexes: `role`, `createdAt`.

## `addresses`

| Column | Type | Notes |
| --- | --- | --- |
| id | text | PK |
| userId | text | FK → users, cascade delete |
| label | text? | e.g. Home/Work |
| fullName, phone, addressLine1 | text | required |
| addressLine2 | text? | optional |
| city, state, postalCode, country | text | country defaults to India |
| isDefault | boolean | at most one intended default; enforced in service |
| createdAt / updatedAt | timestamp | |

Index: `userId`. Addresses are snapshotted into `orders.shippingAddressSnapshot` so later
edits do not alter historical orders.

## Session tables

`refresh_tokens` stores a SHA-256 hash of the refresh token (never the raw token), expiry,
user agent/IP, and `revokedAt`. `password_reset_tokens` stores a hashed one-hour token and
`usedAt`. Both cascade with the user.

## Audit logs

`sensitive admin mutations` write to `audit_logs`: acting user, action (`METHOD /path`),
entity, entity id, IP, query metadata. Request bodies are deliberately not stored.
