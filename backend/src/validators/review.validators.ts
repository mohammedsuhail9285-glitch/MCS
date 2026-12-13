import { z } from "zod";

export const reviewCreateSchema = z.object({
  productId: z.string().min(1),
  rating: z.coerce.number().int().min(1, "Choose a rating").max(5),
  title: z.string().trim().max(100).optional(),
  comment: z.string().trim().min(10, "Please write at least 10 characters").max(1500),
});

export const reviewUpdateSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5).optional(),
  title: z.string().trim().max(100).optional(),
  comment: z.string().trim().min(10).max(1500).optional(),
});

export const reviewModerateSchema = z.object({
  isApproved: z.boolean(),
});
