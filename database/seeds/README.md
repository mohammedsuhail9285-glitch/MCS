# Seeds

The authoritative seed is `database/prisma/seed.ts`. It is deterministic enough for
development and includes:

- 6 categories and 18 bicycles with full specifications and original imagery.
- 50+ size/colour variants with inventory and opening movements.
- Admin/customer/reviewer accounts, addresses, wishlist.
- 3 coupons, 5 sample orders in different states, reviews, newsletter and settings.

Run it with:

```bash
npm --prefix backend run db:seed
```

This folder is reserved for additional fixture sets (for example a demo dataset for a
specific category or a load-testing dataset). Any extra seed must remain sample data and
must never be run against production without review.
