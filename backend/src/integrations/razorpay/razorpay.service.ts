import crypto from "crypto";
import Razorpay from "razorpay";
import { env, razorpayEnabled } from "../../config/env";
import { ApiError } from "../../middleware/errorHandler";
import { logger } from "../../logger";

let client: Razorpay | null = null;

export function getRazorpay(): Razorpay {
  if (!razorpayEnabled) {
    throw new ApiError(
      503,
      "Online payments are not configured. Add Razorpay test keys to the backend .env, or choose Cash on Delivery.",
    );
  }
  if (!client) {
    client = new Razorpay({
      key_id: env.RAZORPAY_KEY_ID,
      key_secret: env.RAZORPAY_KEY_SECRET,
    });
  }
  return client;
}

export async function createRazorpayOrder(input: {
  amountPaise: number;
  receipt: string;
  notes?: Record<string, string>;
}) {
  const razorpay = getRazorpay();
  const order = await razorpay.orders.create({
    amount: input.amountPaise,
    currency: env.RAZORPAY_CURRENCY,
    receipt: input.receipt,
    notes: input.notes,
    payment_capture: true,
  });
  return order;
}

export function verifyPaymentSignature(input: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  signature: string;
}): boolean {
  if (!env.RAZORPAY_KEY_SECRET) return false;
  const expected = crypto
    .createHmac("sha256", env.RAZORPAY_KEY_SECRET)
    .update(`${input.razorpayOrderId}|${input.razorpayPaymentId}`)
    .digest("hex");
  return timingSafeEqual(expected, input.signature);
}

export function verifyWebhookSignature(rawBody: Buffer | string, signature: string): boolean {
  if (!env.RAZORPAY_WEBHOOK_SECRET) return false;
  const expected = crypto
    .createHmac("sha256", env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest("hex");
  return timingSafeEqual(expected, signature);
}

function timingSafeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function refundPayment(paymentId: string, amountPaise: number, notes?: Record<string, string>) {
  const razorpay = getRazorpay();
  const refund = await razorpay.payments.refund(paymentId, {
    amount: amountPaise,
    notes,
  });
  logger.info({ paymentId, refundId: refund.id, amountPaise }, "Razorpay refund created");
  return refund;
}

export async function fetchPayment(paymentId: string) {
  const razorpay = getRazorpay();
  return razorpay.payments.fetch(paymentId);
}
