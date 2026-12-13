import { z } from "zod";

export const categoryCreateSchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug: z.string().trim().max(80).optional(),
  description: z.string().trim().max(1200).optional(),
  image: z.string().trim().max(500).optional(),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.coerce.number().int().min(0).max(999).optional().default(0),
});

export const categoryUpdateSchema = categoryCreateSchema.partial();
