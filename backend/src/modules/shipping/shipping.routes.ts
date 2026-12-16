import { Router } from "express";
import { z } from "zod";
import { optionalAuth } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import { success } from "../../utils/apiResponse";
import { prisma } from "../../config/prisma";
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

export const shippingRouter = Router();
shippingRouter.get("/quote", optionalAuth, controller.quote);

export const newsletterRouter = Router();
newsletterRouter.post(
  "/",
  validate({ body: newsletterSchema }),
  controller.subscribeNewsletter,
);

export const contactRouter = Router();
contactRouter.post("/", validate({ body: contactSchema }), controller.contact);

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
