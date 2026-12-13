import { z } from "zod";

const phoneRegex = /^[+]?[0-9\s-]{7,15}$/;
const postalRegex = /^[0-9]{4,10}$/;

export const addressCreateSchema = z.object({
  label: z.string().trim().max(30).optional(),
  fullName: z.string().trim().min(2, "Full name is required").max(100),
  phone: z.string().trim().regex(phoneRegex, "Enter a valid phone number"),
  addressLine1: z.string().trim().min(4, "Address is required").max(200),
  addressLine2: z.string().trim().max(200).optional().or(z.literal("")),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  postalCode: z.string().trim().regex(postalRegex, "Enter a valid postal code"),
  country: z.string().trim().min(2).max(80).default("India"),
  isDefault: z.boolean().optional().default(false),
});

export const addressUpdateSchema = addressCreateSchema.partial();

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().regex(phoneRegex, "Enter a valid phone number").optional().or(z.literal("")),
});
