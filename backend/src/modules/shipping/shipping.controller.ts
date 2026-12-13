import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { created, success } from "../../utils/apiResponse";
import { ApiError } from "../../middleware/errorHandler";
import { prisma } from "../../config/prisma";
import { computeShipping } from "../shipping/shipping.service";
import { getCart } from "../cart/cart.service";

export const quote = asyncHandler(async (req: Request, res: Response) => {
  const method = req.query.deliveryMethod === "express" ? "express" : "standard";
  let subtotal = Number(req.query.subtotal) || 0;
  if (req.user) {
    const cart = await getCart(req.user.sub);
    subtotal = cart.subtotal;
  }
  if (!subtotal) throw ApiError.badRequest("Add an item to your cart to see delivery charges");
  const shipping = computeShipping(subtotal, method);
  return success(res, {
    ...shipping,
    freeThreshold: 4999,
    subtotal,
  }, "Delivery quote");
});

export const subscribeNewsletter = asyncHandler(async (req: Request, res: Response) => {
  const email = String(req.body.email).trim().toLowerCase();
  await prisma.newsletterSubscription.upsert({
    where: { email },
    create: { email },
    update: { isActive: true },
  });
  return created(res, null, "You are subscribed to Cadence news");
});

export const contact = asyncHandler(async (req: Request, res: Response) => {
  const message = await prisma.contactMessage.create({
    data: {
      name: req.body.name,
      email: String(req.body.email).trim().toLowerCase(),
      phone: req.body.phone || null,
      subject: req.body.subject,
      message: req.body.message,
    },
  });
  return created(res, { id: message.id }, "Message received. Our team will reply soon.");
});
