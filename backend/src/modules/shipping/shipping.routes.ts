import { Router } from "express";
import { z } from "zod";
import { optionalAuth } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import { success } from "../../utils/apiResponse";
import { prisma } from "../../config/prisma";
import { formLimiter } from "../../middleware/rateLimit";
import * as controller from "./shipping.controller";

const newsletterSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
});

const contactSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  subject: z.string().trim().min(3).max(120),
  message: z.string().trim().min(10).max(2000),
});

const serviceBookingSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^[+]?[0-9\s-]{7,15}$/, "Enter a valid phone number"),
  email: z.string().trim().toLowerCase().email("Enter a valid email").optional().or(z.literal("")),
  bikeBrand: z.string().trim().max(60).optional().or(z.literal("")),
  bikeModel: z.string().trim().max(80).optional().or(z.literal("")),
  serviceType: z.string().trim().min(2).max(80),
  preferredDate: z.string().min(4),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const shippingRouter = Router();
shippingRouter.get("/quote", optionalAuth, controller.quote);

export const newsletterRouter = Router();
newsletterRouter.post(
  "/",
  formLimiter,
  validate({ body: newsletterSchema }),
  controller.subscribeNewsletter,
);

export const contactRouter = Router();
contactRouter.post("/", formLimiter, validate({ body: contactSchema }), controller.contact);

const serviceStatusQuerySchema = z.object({
  id: z.string().trim().min(4).max(60),
  contact: z.string().trim().min(5).max(120),
});

export const serviceBookingRouter = Router();
serviceBookingRouter.post(
  "/",
  formLimiter,
  validate({ body: serviceBookingSchema }),
  controller.bookService,
);
serviceBookingRouter.get(
  "/status",
  formLimiter,
  validate({ query: serviceStatusQuerySchema }),
  controller.serviceStatus,
);

// Public shop settings used by the storefront footer / contact page.
export const settingsRouter = Router();
settingsRouter.get(
  "/public",
  asyncHandler(async (_req, res) => {
    const settings = await prisma.storeSetting.findMany();
    const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));
    return success(res, map, "Public settings");
  }),
);
