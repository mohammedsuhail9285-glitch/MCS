import { z } from "zod";

export const addToCartSchema = z.object({
  variantId: z.string().min(1, "Choose a size and colour"),
  quantity: z.coerce.number().int().min(1).max(10).default(1),
});

export const updateCartItemSchema = z.object({
  quantity: z.coerce.number().int().min(0).max(10),
});
