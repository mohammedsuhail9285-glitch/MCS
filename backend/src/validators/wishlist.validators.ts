import { z } from "zod";

export const wishlistAddSchema = z.object({
  productId: z.string().min(1),
});

export const wishlistMoveSchema = z.object({
  variantId: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(10).default(1),
});
