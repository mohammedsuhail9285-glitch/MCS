# Categories

See also `products.md`.

| Field | Type | Rules |
| --- | --- | --- |
| id | text | PK, cuid |
| name | text | unique, 2–60 chars |
| slug | text | unique, auto-generated from name if omitted |
| description | text? | up to 1200 chars |
| image | text? | local path or Cloudinary URL |
| isActive | boolean | hides category and its storefront nav/filters |
| sortOrder | int | ascending display order |
| createdAt / updatedAt | timestamp | |

## Behaviour

- Public listing returns active categories plus `productCount` (active products only).
- Category detail returns the category and up to 8 featured products; the full filtered
  list is served by `/products?category=<slug>`.
- Slugs are deduplicated (`mountain-bikes`, `mountain-bikes-1`, …).
- Deleting a category with products returns `409`; deactivate it instead.
- Category images are shown on the homepage bento grid, `/categories`, and category hero.
- Six seed categories exist: mountain, road, hybrid, city, kids, electric. The admin can add
  more, but the shop remains bicycle-only by policy.
