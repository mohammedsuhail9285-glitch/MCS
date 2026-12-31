import crypto from "crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { env, isProd, razorpayEnabled } from "../../config/env";
import { STORE_CONFIG } from "../../config/store";
import { ApiError } from "../../middleware/errorHandler";
import { toNumber } from "../../utils/money";
import {
  createRazorpayOrder,
  verifyPaymentSignature,
  verifyWebhookSignature,
} from "../../integrations/razorpay/razorpay.service";
import { getOrderForUser } from "../orders/order.service";
import { logger } from "../../logger";

function createDemoSignature(orderId: string, paymentId: string): string {
  return crypto
    .createHmac("sha256", env.JWT_ACCESS_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
}

export function paymentConfig() {
  return {
    onlineEnabled: razorpayEnabled,
    demoMode: !razorpayEnabled && !isProd,
    codEnabled: true,
    codMaxOrderValue: STORE_CONFIG.commerce.codMaxOrderValue,
    bookingAdvancePercent: STORE_CONFIG.commerce.bookingAdvancePercent,
    keyId: razorpayEnabled ? env.RAZORPAY_KEY_ID : null,
    currency: env.RAZORPAY_CURRENCY,
    provider: "razorpay" as const,
  };
}

export async function createOnlinePaymentOrder(userId: string, orderId: string) {
  if (!razorpayEnabled && isProd) {
    throw new ApiError(503, "Online payments are not configured for this store yet.");
  }
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { payments: true, user: true },
  });
  if (!order || order.userId !== userId) throw ApiError.notFound("Order not found");
  if (order.paymentStatus === "PAID") throw ApiError.conflict("This order is already paid");
  if (order.status === "CANCELLED") throw ApiError.conflict("This order was cancelled");
  if (order.paymentMethod !== "RAZORPAY") {
    throw ApiError.badRequest("This order is not set up for online payment");
  }

  let payment = order.payments.find((p) => p.provider === "RAZORPAY");
  const expectedAmount = order.isBookingAdvance && toNumber(order.advancePaid) > 0
    ? order.advancePaid
    : order.total;

  if (!payment) {
    payment = await prisma.payment.create({
      data: {
        orderId: order.id,
        provider: "RAZORPAY",
        amount: expectedAmount,
        currency: order.currency,
        status: "PENDING",
      },
    });
  }

  if (!razorpayEnabled && !isProd) {
    const demoOrderId = payment.providerOrderId || `demo_order_${order.id}`;
    const demoPaymentId = `demo_pay_${order.orderNumber}`;
    if (!payment.providerOrderId) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { providerOrderId: demoOrderId, status: "PENDING" },
      });
    }
    return {
      demoMode: true,
      keyId: "rzp_test_demo",
      razorpayOrderId: demoOrderId,
      demoPaymentId,
      demoSignature: createDemoSignature(demoOrderId, demoPaymentId),
      amount: Math.round(toNumber(payment.amount) * 100),
      currency: payment.currency,
      orderNumber: order.orderNumber,
      name: STORE_CONFIG.storeName,
      description: `Order ${order.orderNumber}`,
      prefill: {
        name: order.user.name,
        email: order.user.email,
        contact: order.user.phone ?? "",
      },
    };
  }

  if (payment.providerOrderId) {
    return {
      demoMode: false,
      keyId: env.RAZORPAY_KEY_ID,
      razorpayOrderId: payment.providerOrderId,
      amount: Math.round(toNumber(payment.amount) * 100),
      currency: payment.currency,
      orderNumber: order.orderNumber,
      name: STORE_CONFIG.storeName,
      description: `Order ${order.orderNumber}`,
      prefill: {
        name: order.user.name,
        email: order.user.email,
        contact: order.user.phone ?? "",
      },
    };
  }

  const amountPaise = Math.round(toNumber(payment.amount) * 100);
  const razorpayOrder = await createRazorpayOrder({
    amountPaise,
    receipt: order.orderNumber,
    notes: { orderId: order.id, orderNumber: order.orderNumber },
  });

  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      providerOrderId: razorpayOrder.id,
      amount: new Prisma.Decimal(amountPaise / 100),
      status: "PENDING",
    },
  });

  return {
    demoMode: false,
    keyId: env.RAZORPAY_KEY_ID,
    razorpayOrderId: razorpayOrder.id,
    amount: amountPaise,
    currency: razorpayOrder.currency,
    orderNumber: order.orderNumber,
    name: STORE_CONFIG.storeName,
    description: `Order ${order.orderNumber}`,
    prefill: {
      name: order.user.name,
      email: order.user.email,
      contact: order.user.phone ?? "",
    },
  };
}

export async function verifyPayment(
  userId: string,
  input: {
    orderId: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    signature: string;
  },
) {
  const order = await prisma.order.findUnique({
    where: { id: input.orderId },
    include: { payments: true },
  });
  if (!order || order.userId !== userId) throw ApiError.notFound("Order not found");

  const payment = order.payments.find((p) => p.providerOrderId === input.razorpayOrderId);
  if (!payment) throw ApiError.badRequest("Payment does not belong to this order");

  if (order.paymentStatus === "PAID") {
    return getOrderForUser(userId, order.id);
  }

  const valid = razorpayEnabled
    ? verifyPaymentSignature({
        razorpayOrderId: input.razorpayOrderId,
        razorpayPaymentId: input.razorpayPaymentId,
        signature: input.signature,
      })
    : !isProd &&
      input.razorpayOrderId.startsWith("demo_order_") &&
      createDemoSignature(input.razorpayOrderId, input.razorpayPaymentId) === input.signature;
  if (!valid) {
    await prisma.$transaction([
      prisma.payment.update({
        where: { id: payment.id },
        data: { status: "FAILED", failureReason: "Signature verification failed" },
      }),
      prisma.orderEvent.create({
        data: {
          orderId: order.id,
          status: "PENDING",
          message: "Payment signature could not be verified. Payment not accepted.",
          createdBy: "SYSTEM",
        },
      }),
    ]);
    throw ApiError.badRequest("Payment could not be verified. You have not been charged.");
  }

  await prisma.$transaction(async (tx) => {
    const fresh = await tx.payment.findUnique({ where: { id: payment.id } });
    if (fresh?.status === "PAID") return;

    await tx.payment.update({
      where: { id: payment.id },
      data: {
        providerPaymentId: input.razorpayPaymentId,
        providerSignature: input.signature,
        status: "PAID",
      },
    });
    await tx.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: "PAID",
        status: "CONFIRMED",
        confirmedAt: new Date(),
      },
    });
    await tx.orderEvent.create({
      data: {
        orderId: order.id,
        status: "CONFIRMED",
        message: "Payment verified successfully. Order confirmed.",
        createdBy: "SYSTEM",
      },
    });
  });

  return getOrderForUser(userId, order.id);
}

interface RazorpayWebhookPayload {
  event: string;
  payload?: {
    payment?: {
      entity?: {
        id: string;
        order_id: string;
        amount: number;
        method?: string;
        error_description?: string;
        status?: string;
      };
    };
    refund?: {
      entity?: {
        id: string;
        payment_id: string;
        amount: number;
        status?: string;
      };
    };
  };
}

export async function handleWebhook(rawBody: Buffer, signature: string) {
  if (!verifyWebhookSignature(rawBody, signature)) {
    throw ApiError.unauthorized("Invalid webhook signature");
  }

  const payload = JSON.parse(rawBody.toString("utf8")) as RazorpayWebhookPayload;
  const event = payload.event;
  logger.info({ event }, "Razorpay webhook received");

  if (event === "payment.captured" || event === "payment.authorized" || event === "payment.failed") {
    const entity = payload.payload?.payment?.entity;
    if (!entity?.order_id) return { processed: false, reason: "No order reference" };

    const payment = await prisma.payment.findUnique({
      where: { providerOrderId: entity.order_id },
      include: { order: true },
    });
    if (!payment) return { processed: false, reason: "Unknown payment order" };

    if (event === "payment.failed") {
      if (payment.status === "PAID") return { processed: true, reason: "Already paid" };
      await prisma.$transaction([
        prisma.payment.update({
          where: { id: payment.id },
          data: {
            status: "FAILED",
            providerPaymentId: entity.id,
            failureReason: entity.error_description ?? "Payment failed",
          },
        }),
        prisma.orderEvent.create({
          data: {
            orderId: payment.orderId,
            status: payment.order.status,
            message: "Payment failed at the provider. Order remains pending.",
            createdBy: "WEBHOOK",
          },
        }),
      ]);
      return { processed: true, reason: "Failure recorded" };
    }

    if (payment.status === "PAID") return { processed: true, reason: "Already processed" };

    if (event === "payment.authorized" && entity.status !== "captured") {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: "AUTHORIZED", providerPaymentId: entity.id },
      });
      return { processed: true, reason: "Authorisation recorded" };
    }

    await prisma.$transaction(async (tx) => {
      const fresh = await tx.payment.findUnique({ where: { id: payment.id } });
      if (fresh?.status === "PAID") return;
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: "PAID",
          providerPaymentId: entity.id,
          method: entity.method,
        },
      });
      await tx.order.update({
        where: { id: payment.orderId },
        data: {
          paymentStatus: "PAID",
          ...(payment.order.status === "PENDING"
            ? { status: "CONFIRMED", confirmedAt: new Date() }
            : {}),
        },
      });
      await tx.orderEvent.create({
        data: {
          orderId: payment.orderId,
          status: "CONFIRMED",
          message: "Payment captured (webhook). Order confirmed.",
          createdBy: "WEBHOOK",
        },
      });
    });
    return { processed: true, reason: "Payment captured" };
  }

  if (event === "refund.processed" || event === "refund.created") {
    const entity = payload.payload?.refund?.entity;
    if (!entity?.payment_id) return { processed: false, reason: "No payment reference" };
    const payment = await prisma.payment.findUnique({
      where: { providerPaymentId: entity.payment_id },
    });
    if (!payment) return { processed: false, reason: "Unknown payment" };

    await prisma.$transaction([
      prisma.payment.update({ where: { id: payment.id }, data: { status: "REFUNDED" } }),
      prisma.order.update({
        where: { id: payment.orderId },
        data: { paymentStatus: "REFUNDED", status: "REFUNDED" },
      }),
      prisma.orderEvent.create({
        data: {
          orderId: payment.orderId,
          status: "REFUNDED",
          message: "Refund processed by provider (webhook).",
          createdBy: "WEBHOOK",
        },
      }),
    ]);
    return { processed: true, reason: "Refund recorded" };
  }

  return { processed: false, reason: `Unhandled event ${event}` };
}
