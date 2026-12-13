# Products & categories

## `categories`

`id`, `name` (unique), `slug` (unique), `description?`, `image?`, `isActive` (default true),
`sortOrder` (default 0), timestamps.

Products reference categories with `onDelete: Restrict`; a category with products cannot be
deleted. `GET /categories` returns active categories with a count of active products.

## `products`

| Column | Type | Notes |
| --- | --- | --- |
| id | text | PK |
| name, slug | text | slug unique |
| description | text | full copy |
| shortDescription | text? | cards/search |
| brand | text | indexed |
| categoryId | text | FK → categories, restrict |
| price | Decimal(12,2) | base price |
| compareAtPrice | Decimal(12,2)? | strike-through / discount display |
| sku | text | unique product-level SKU |
| material | text? | frame material (filter) |
| wheelSize | text? | e.g. 29", 700c, 16" |
| gearCount | int? | 1, 7, 12, 22 … |
| brakeType | text? | hydraulic/mechanical disc, V-brake |
| suspensionType | text? | rigid/hardtail/full suspension |
| weight | Decimal(6,2)? | kilograms |
| isActive | boolean | hidden from storefront when false |
| isFeatured / isNewArrival / isBestseller | boolean | merchandising flags |
| tags | text[] | search tags |
| createdAt / updatedAt | timestamp | |

Indexes: categoryId, brand, price, `(isActive,isFeatured)`, `(isActive,isNewArrival)`,
`(isActive,isBestseller)`.

## `product_images`

`productId` (cascade), `imageUrl`, `altText?`, `displayOrder` (default 0). The lowest
display order is the card image. Maximum 8 images enforced by API validation.

## `product_variants`

`productId` (cascade), `size`, `color`, `colorHex`, `sku` (unique),
`priceAdjustment` (Decimal, can be negative/positive), `isActive`.

Unique `(productId, size, color)`. Each variant has one inventory row. Effective price is
`product.price + variant.priceAdjustment`.

## Filtering

Server-side filters use Prisma `where` clauses over these columns. `facets` returns distinct
brands/materials/wheel sizes/brake/suspension/gear counts and the price range for the current
category, so the UI never hardcodes catalog options.

## Deletion

Deleting a product with order history archives it (`isActive=false`) instead of removing it,
preserving historical order references. Products without orders are hard-deleted along with
images/variants/inventory.
