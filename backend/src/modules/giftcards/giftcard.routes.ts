import crypto from "crypto";
import { Router, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../../config/prisma";
import { env, isProd, razorpayEnabled } from "../../config/env";
import { STORE_CONFIG } from "../../config/store";
import { asyncHandler } from "../../utils/asyncHandler";
import { created, success } from "../../utils/apiResponse";
import { ApiError } from "../../middleware/errorHandler";
import { validate } from "../../middleware/validate";
import { formLimiter } from "../../middleware/rateLimit";
import { createRazorpayOrder, verifyPaymentSignature } from "../../integrations/razorpay/razorpay.service";

const ALLOWED_DENOMINATIONS = [500, 1000, 2500, 5000, 10000] as const;

const createGiftCardSchema = z.object({
  amount: z.coerce
    .number()
    .int()
    .refine((v) => (ALLOWED_DENOMINATIONS as readonly number[]).includes(v), "Choose a valid voucher denomination"),
  recipientName: z.string().trim().max(80).optional().or(z.literal("")),
  recipientEmail: z.string().trim().toLowerCase().email("Enter a valid recipient email"),
  senderName: z.string().trim().min(2).max(80),
  senderEmail: z.string().trim().toLowerCase().email("Enter a valid sender email"),
  message: z.string().trim().max(400).optional().or(z.literal("")),
});

const verifyGiftCardSchema = z.object({
  amount: z.coerce.number().int().positive(),
  recipientName: z.string().trim().max(80).optional().or(z.literal("")),
  recipientEmail: z.string().trim().toLowerCase().email(),
  senderName: z.string().trim().min(2).max(80),
  senderEmail: z.string().trim().toLowerCase().email(),
  message: z.string().trim().max(400).optional().or(z.literal("")),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

function createDemoSignature(orderId: string, paymentId: string): string {
  return crypto
    .createHmac("sha256", env.JWT_ACCESS_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
}

function generateVoucherCode(): string {
  return `MCS-GIFT-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

const router = Router();

router.post(
  "/create",
  formLimiter,
  validate({ body: createGiftCardSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const { amount, recipientEmail, senderName, senderEmail } = req.body;
    const receipt = `GIFT-${Date.now().toString().slice(-8)}`;

    if (!razorpayEnabled && isProd) {
      throw new ApiError(503, "Online payment is not configured for gift card purchases.");
    }

    if (!razorpayEnabled && !isProd) {
      const demoOrderId = `demo_gift_${Date.now()}`;
      const demoPaymentId = `demo_pay_${receipt}`;
      return success(
        res,
        {
          demoMode: true,
          keyId: "rzp_test_demo",
          razorpayOrderId: demoOrderId,
          demoPaymentId,
          demoSignature: createDemoSignature(demoOrderId, demoPaymentId),
          amount: amount * 100,
          currency: "INR",
          name: STORE_CONFIG.storeName,
          description: `Digital Gift Voucher (${amount} INR) for ${recipientEmail}`,
          prefill: { name: senderName, email: senderEmail },
        },
        "Demo gift card payment initialized",
      );
    }

    const rzpOrder = await createRazorpayOrder({
      amountPaise: amount * 100,
      receipt,
      notes: { type: "gift_card", recipientEmail, senderEmail },
    });

    return success(
      res,
      {
        demoMode: false,
        keyId: env.RAZORPAY_KEY_ID,
        razorpayOrderId: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        name: STORE_CONFIG.storeName,
        description: `Digital Gift Voucher (₹${amount})`,
        prefill: { name: senderName, email: senderEmail },
      },
      "Gift card payment initialized",
    );
  }),
);

router.post(
  "/verify",
  formLimiter,
  validate({ body: verifyGiftCardSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const {
      amount,
      recipientName,
      recipientEmail,
      senderName,
      senderEmail,
      message,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    const valid = razorpayEnabled
      ? verifyPaymentSignature({
          razorpayOrderId: razorpay_order_id,
          razorpayPaymentId: razorpay_payment_id,
          signature: razorpay_signature,
        })
      : !isProd &&
        razorpay_order_id.startsWith("demo_gift_") &&
        createDemoSignature(razorpay_order_id, razorpay_payment_id) === razorpay_signature;

    if (!valid) {
      throw ApiError.badRequest("Gift card payment signature could not be verified.");
    }

    const code = generateVoucherCode();
    const expiresAt = new Date();
    expiresAt.setFullYear(expiresAt.getFullYear() + 1);

    const [coupon] = await prisma.$transaction([
      prisma.coupon.create({
        data: {
          code,
          description: `Digital Gift Voucher (₹${amount}) from ${senderName} to ${recipientName || recipientEmail}`,
          discountType: "FIXED",
          discountValue: new Prisma.Decimal(amount),
          minimumOrderValue: new Prisma.Decimal(0),
          usageLimit: 1,
          perUserLimit: 1,
          expiresAt,
          isActive: true,
        },
      }),
      prisma.contactMessage.create({
        data: {
          name: senderName,
          email: senderEmail,
          subject: `[Gift Card Issued] ${code} — ₹${amount}`,
          message: `Voucher ${code} issued for ${recipientName || "Rider"} <${recipientEmail}>. Payment Ref: ${razorpay_payment_id}.${message ? ` Note: ${message}` : ""}`,
        },
      }),
    ]);

    return created(
      res,
      {
        code: coupon.code,
        amount,
        expiresAt: coupon.expiresAt,
        recipientEmail,
      },
      "Gift voucher issued and ready to redeem at checkout",
    );
  }),
);

export default router;
