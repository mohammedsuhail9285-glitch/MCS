import { z } from "zod";
import { GSTIN_REGEX } from "../utils/gst";

export const shippingAddressSchema = z.object({
  label: z.string().trim().max(30).optional(),
  fullName: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(/^[+]?[0-9\s-]{7,15}$/, "Enter a valid phone number"),
  addressLine1: z.string().trim().min(4).max(200),
  addressLine2: z.string().trim().max(200).optional().or(z.literal("")),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  postalCode: z.string().trim().regex(/^[0-9]{4,10}$/, "Enter a valid postal code"),
  country: z.string().trim().min(2).max(80).default("India"),
});

export const orderItemInputSchema = z.object({
  variantId: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(10),
});

export const createOrderSchema = z
  .object({
    addressId: z.string().min(1).optional(),
    shippingAddress: shippingAddressSchema.optional(),
    saveAddress: z.boolean().optional().default(false),
    deliveryMethod: z.enum(["pickup", "local_pollachi", "standard", "express"]).default("standard"),
    paymentMethod: z.enum(["razorpay", "cod"]).default("cod"),
    isBookingAdvance: z.boolean().optional().default(false),
    isB2B: z.boolean().optional().default(false),
    buyerCompanyName: z.string().trim().max(140).optional().or(z.literal("")),
    buyerGstin: z
      .string()
      .trim()
      .toUpperCase()
      .optional()
      .or(z.literal(""))
      .refine((v) => !v || GSTIN_REGEX.test(v), "Enter a valid 15-character GSTIN"),
    couponCode: z.string().trim().toUpperCase().max(30).optional().or(z.literal("")),
    customerNote: z.string().trim().max(500).optional(),
    items: z.array(orderItemInputSchema).min(1).max(20).optional(),
  })
  .refine(
    (data) => data.deliveryMethod === "pickup" || Boolean(data.addressId) || Boolean(data.shippingAddress),
    {
      message: "A delivery address is required for shipped orders",
      path: ["addressId"],
    },
  )
  .refine((data) => !data.isB2B || (Boolean(data.buyerGstin) && Boolean(data.buyerCompanyName)), {
    message: "Company name and 15-character GSTIN are required for B2B GST billing",
    path: ["buyerGstin"],
  });

export const updateOrderStatusSchema = z.object({
  status: z.enum([
    "PENDING",
    "CONFIRMED",
    "PROCESSING",
    "READY_FOR_PICKUP",
    "SHIPPED",
    "DELIVERED",
    "CANCELLED",
    "REFUNDED",
  ]),
  message: z.string().trim().max(300).optional(),
});

export const updateTrackingSchema = z.object({
  trackingNumber: z.string().trim().max(60).optional().or(z.literal("")),
  carrier: z.string().trim().max(60).optional().or(z.literal("")),
  estimatedDeliveryAt: z.coerce.date().optional().nullable(),
});

export const cancelOrderSchema = z.object({
  reason: z.string().trim().max(300).optional(),
});

export const orderQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
});

export const adminOrderQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  status: z
    .enum([
      "PENDING",
      "CONFIRMED",
      "PROCESSING",
      "READY_FOR_PICKUP",
      "SHIPPED",
      "DELIVERED",
      "CANCELLED",
      "REFUNDED",
    ])
    .optional(),
  paymentStatus: z
    .enum(["PENDING", "AUTHORIZED", "PAID", "FAILED", "REFUNDED", "PARTIALLY_REFUNDED"])
    .optional(),
  search: z.string().trim().max(120).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});
