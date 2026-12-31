import { z } from "zod";

const queryString = z.string().trim().min(1).max(120);
const optionalNumber = z
  .union([z.string(), z.number()])
  .optional()
  .transform((v) => (v === undefined || v === "" ? undefined : Number(v)));

export const productQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(60).optional().default(12),
  category: queryString.optional(),
  brand: z.union([z.string(), z.array(z.string())]).optional(),
  material: z.union([z.string(), z.array(z.string())]).optional(),
  wheelSize: z.union([z.string(), z.array(z.string())]).optional(),
  brakeType: z.union([z.string(), z.array(z.string())]).optional(),
  suspensionType: z.union([z.string(), z.array(z.string())]).optional(),
  gearCount: z.union([z.string(), z.array(z.string())]).optional(),
  minPrice: optionalNumber,
  maxPrice: optionalNumber,
  availability: z.enum(["in-stock", "out-of-stock"]).optional(),
  search: z.string().trim().max(120).optional(),
  ids: z.string().optional(),
  featured: z.enum(["true", "false"]).optional(),
  newArrival: z.enum(["true", "false"]).optional(),
  bestseller: z.enum(["true", "false"]).optional(),
  onSale: z.enum(["true", "false"]).optional(),
  sort: z.enum(["newest", "oldest", "price-asc", "price-desc", "popular", "rating"]).optional(),
});

export const suggestionQuerySchema = z.object({
  q: z.string().trim().min(1).max(80),
});

export const variantInputSchema = z.object({
  id: z.string().optional(),
  size: z.string().trim().min(1).max(30),
  color: z.string().trim().min(1).max(40),
  colorHex: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour like #111827")
    .optional(),
  sku: z.string().trim().min(2).max(60).optional(),
  priceAdjustment: z.coerce.number().min(-100000).max(100000).optional().default(0),
  stock: z.coerce.number().int().min(0).max(100000).optional().default(0),
  isActive: z.boolean().optional().default(true),
});

export const productCreateSchema = z.object({
  name: z.string().trim().min(3).max(120),
  slug: z.string().trim().max(90).optional(),
  description: z.string().trim().min(20).max(6000),
  shortDescription: z.string().trim().max(300).optional(),
  brand: z.string().trim().min(1).max(60),
  categoryId: z.string().min(1, "Choose a category"),
  price: z.coerce.number().positive().max(1000000),
  compareAtPrice: z.coerce.number().positive().max(1000000).optional().nullable(),
  sku: z.string().trim().min(2).max(60),
  material: z.string().trim().max(60).optional(),
  wheelSize: z.string().trim().max(30).optional(),
  gearCount: z.coerce.number().int().min(0).max(30).optional().nullable(),
  brakeType: z.string().trim().max(60).optional(),
  suspensionType: z.string().trim().max(60).optional(),
  weight: z.coerce.number().positive().max(1000).optional().nullable(),
  hsnCode: z.string().trim().min(4).max(12).optional().default("87120010"),
  gstRate: z.coerce.number().min(0).max(28).optional().default(5),
  isActive: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
  isNewArrival: z.boolean().optional().default(false),
  isBestseller: z.boolean().optional().default(false),
  tags: z.array(z.string().trim().max(30)).max(12).optional().default([]),
  images: z
    .array(
      z.object({
        imageUrl: z.string().trim().min(1).max(500),
        altText: z.string().trim().max(150).optional(),
      }),
    )
    .max(8)
    .optional()
    .default([]),
  variants: z.array(variantInputSchema).min(1, "Add at least one size/colour variant").max(30),
});

export const productUpdateSchema = productCreateSchema.partial().extend({
  images: z
    .array(
      z.object({
        imageUrl: z.string().trim().min(1).max(500),
        altText: z.string().trim().max(150).optional(),
      }),
    )
    .max(8)
    .optional(),
  variants: z.array(variantInputSchema).max(30).optional(),
});

export const adminProductQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  search: z.string().trim().max(120).optional(),
  category: z.string().trim().max(90).optional(),
  status: z.enum(["active", "inactive"]).optional(),
  sort: z.enum(["newest", "oldest", "price-asc", "price-desc"]).optional(),
});

export const stockAdjustSchema = z.object({
  change: z.coerce.number().int().min(-100000).max(100000).refine((v) => v !== 0, "Change cannot be zero"),
  reason: z.enum(["RESTOCK", "SALE", "RETURN", "ADJUSTMENT", "RESERVATION", "RELEASE"]),
  note: z.string().trim().max(200).optional(),
});
