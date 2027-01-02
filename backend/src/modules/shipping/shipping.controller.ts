import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { created, success } from "../../utils/apiResponse";
import { ApiError } from "../../middleware/errorHandler";
import { prisma } from "../../config/prisma";
import { STORE_CONFIG } from "../../config/store";
import { computeShipping, deliveryMethods, type DeliveryMethod } from "../shipping/shipping.service";
import { getCart } from "../cart/cart.service";

export const quote = asyncHandler(async (req: Request, res: Response) => {
  const rawMethod = String(req.query.deliveryMethod || "standard");
  const method: DeliveryMethod = (deliveryMethods as readonly string[]).includes(rawMethod)
    ? (rawMethod as DeliveryMethod)
    : "standard";
  let subtotal = Number(req.query.subtotal) || 0;
  if (req.user) {
    const cart = await getCart(req.user.sub);
    subtotal = cart.subtotal;
  }
  if (!subtotal) throw ApiError.badRequest("Add an item to your cart to see delivery charges");
  const shipping = computeShipping(subtotal, method);
  return success(
    res,
    {
      ...shipping,
      freeThreshold: STORE_CONFIG.commerce.freeAccessoryShippingThreshold,
      codMaxOrderValue: STORE_CONFIG.commerce.codMaxOrderValue,
      subtotal,
    },
    "Delivery quote",
  );
});

export const subscribeNewsletter = asyncHandler(async (req: Request, res: Response) => {
  const email = String(req.body.email).trim().toLowerCase();
  await prisma.newsletterSubscription.upsert({
    where: { email },
    create: { email },
    update: { isActive: true },
  });
  return created(res, null, `You are subscribed to ${STORE_CONFIG.storeName} news`);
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

export const bookService = asyncHandler(async (req: Request, res: Response) => {
  const booking = await prisma.serviceBooking.create({
    data: {
      name: req.body.name,
      phone: req.body.phone,
      email: req.body.email ? String(req.body.email).trim().toLowerCase() : null,
      bikeBrand: req.body.bikeBrand || null,
      bikeModel: req.body.bikeModel || null,
      serviceType: req.body.serviceType,
      preferredDate: new Date(req.body.preferredDate),
      notes: req.body.notes || null,
    },
  });
  return created(
    res,
    { id: booking.id },
    `Workshop appointment booked at ${STORE_CONFIG.storeName}, ${STORE_CONFIG.city}.`,
  );
});

export const serviceStatus = asyncHandler(async (req: Request, res: Response) => {
  const rawId = String(req.query.id).trim();
  const contact = String(req.query.contact).trim();
  const normalizedPhone = contact.replace(/\D/g, "");

  const candidates = await prisma.serviceBooking.findMany({
    where: {
      OR: [{ id: rawId }, { id: { endsWith: rawId.toLowerCase() } }],
    },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  const match = candidates.find((b) => {
    const emailMatch = b.email && b.email.toLowerCase() === contact.toLowerCase();
    const phoneDigits = b.phone.replace(/\D/g, "");
    const phoneMatch =
      normalizedPhone.length >= 6 &&
      (phoneDigits === normalizedPhone || phoneDigits.endsWith(normalizedPhone.slice(-10)));
    return Boolean(emailMatch || phoneMatch);
  });

  if (!match) {
    throw ApiError.notFound("No workshop booking matched that Booking ID and phone/email.");
  }

  return success(
    res,
    {
      id: match.id,
      status: match.status,
      serviceType: match.serviceType,
      bikeBrand: match.bikeBrand,
      bikeModel: match.bikeModel,
      preferredDate: match.preferredDate,
      createdAt: match.createdAt,
    },
    "Service booking status fetched",
  );
});
