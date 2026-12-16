import { z } from "zod";

export const couponCreateSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .min(3)
      .max(30)
      .regex(/^[A-Z0-9_-]+$/, "Use letters, numbers, dashes or underscores"),
    description: z.string().trim().max(200).optional(),
    discountType: z.enum(["PERCENTAGE", "FIXED"]),
    discountValue: z.coerce.number().positive().max(100000),
    minimumOrderValue: z.coerce.number().min(0).max(1000000).optional().default(0),
    maximumDiscount: z.coerce.number().positive().max(1000000).optional().nullable(),
    usageLimit: z.coerce.number().int().positive().max(1000000).optional().nullable(),
    perUserLimit: z.coerce.number().int().positive().max(100).optional().nullable(),
    startsAt: z.coerce.date().optional().nullable(),
    expiresAt: z.coerce.date().optional().nullable(),
    isActive: z.boolean().optional().default(true),
  })
  .refine((data) => data.discountType !== "PERCENTAGE" || data.discountValue <= 100, {
    message: "Percentage discount cannot exceed 100",
    path: ["discountValue"],
  })
  .refine((data) => !data.startsAt || !data.expiresAt || data.expiresAt > data.startsAt, {
    message: "Expiry must be after the start date",
    path: ["expiresAt"],
  });

export const couponUpdateSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(3)
    .max(30)
    .regex(/^[A-Z0-9_-]+$/)
    .optional(),
  description: z.string().trim().max(200).optional(),
  discountType: z.enum(["PERCENTAGE", "FIXED"]).optional(),
  discountValue: z.coerce.number().positive().max(100000).optional(),
  minimumOrderValue: z.coerce.number().min(0).max(1000000).optional(),
  maximumDiscount: z.coerce.number().positive().max(1000000).optional().nullable(),
  usageLimit: z.coerce.number().int().positive().max(1000000).optional().nullable(),
  perUserLimit: z.coerce.number().int().positive().max(100).optional().nullable(),
  startsAt: z.coerce.date().optional().nullable(),
  expiresAt: z.coerce.date().optional().nullable(),
  isActive: z.boolean().optional(),
});

export const couponValidateSchema = z.object({
  code: z.string().trim().toUpperCase().min(1, "Enter a coupon code").max(30),
  subtotal: z.coerce.number().min(0).optional(),
});
