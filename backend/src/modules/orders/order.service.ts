import {
  Order,
  OrderEvent,
  OrderItem,
  OrderStatus,
  Payment,
  PaymentStatus,
  Prisma,
  User,
} from "@prisma/client";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../middleware/errorHandler";
import { ORDER_STATUS_FLOW, SHIPPING } from "../../config/constants";
import { STORE_CONFIG } from "../../config/store";
import { toNumber, roundMoney } from "../../utils/money";
import { computeLineGst, isIntraStateOrder } from "../../utils/gst";
import { generateOrderNumber, pagination } from "../../utils/orderNumber";
import { evaluateCoupon } from "../coupons/coupon.service";
import { computeShipping, deliveryDate } from "../shipping/shipping.service";
import { isProd, razorpayEnabled } from "../../config/env";
import { refundPayment } from "../../integrations/razorpay/razorpay.service";
import { emailTemplates, sendMail } from "../../integrations/email/email.service";
import { z } from "zod";
import type { createOrderSchema } from "../../validators/order.validators";
import { serializePayment } from "../payments/payment.serializer";

type CreateOrderInput = z.infer<typeof createOrderSchema>;

const orderInclude = {
  items: true,
  events: { orderBy: { createdAt: "asc" as const } },
  payments: { orderBy: { createdAt: "desc" as const } },
  user: { select: { id: true, name: true, email: true, phone: true } },
} satisfies Prisma.OrderInclude;

type OrderFull = Order & {
  items: OrderItem[];
  events: OrderEvent[];
  payments: Payment[];
  user?: Pick<User, "id" | "name" | "email" | "phone">;
};

export function serializeOrder(order: OrderFull, options: { admin?: boolean } = {}) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod,
    subtotal: toNumber(order.subtotal),
    discount: toNumber(order.discount),
    shippingCharge: toNumber(order.shippingCharge),
    taxAmount: toNumber(order.taxAmount),
    cgstAmount: toNumber(order.cgstAmount),
    sgstAmount: toNumber(order.sgstAmount),
    igstAmount: toNumber(order.igstAmount),
    total: toNumber(order.total),
    currency: order.currency,
    invoiceNumber: order.invoiceNumber,
    invoiceDate: order.invoiceDate,
    isB2B: order.isB2B,
    buyerCompanyName: order.buyerCompanyName,
    buyerGstin: order.buyerGstin,
    isBookingAdvance: order.isBookingAdvance,
    advancePaid: toNumber(order.advancePaid),
    balanceDue: toNumber(order.balanceDue),
    couponCode: order.couponCode,
    deliveryMethod: order.deliveryMethod,
    shippingAddress: order.shippingAddressSnapshot,
    billingAddress: order.billingAddressSnapshot,
    customerNote: order.customerNote,
    trackingNumber: order.trackingNumber,
    carrier: order.carrier,
    estimatedDeliveryAt: order.estimatedDeliveryAt,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    confirmedAt: order.confirmedAt,
    shippedAt: order.shippedAt,
    deliveredAt: order.deliveredAt,
    cancelledAt: order.cancelledAt,
    cancellationReason: order.cancellationReason,
    items: order.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      variantId: item.variantId,
      name: item.productNameSnapshot,
      slug: item.productSlugSnapshot,
      image: item.imageSnapshot,
      sku: item.skuSnapshot,
      variant: item.variantSnapshot,
      quantity: item.quantity,
      unitPrice: toNumber(item.unitPrice),
      totalPrice: toNumber(item.totalPrice),
      hsnCode: item.hsnCodeSnapshot,
      gstRate: toNumber(item.gstRateSnapshot),
      taxableValue: toNumber(item.taxableValue),
      cgstAmount: toNumber(item.cgstAmount),
      sgstAmount: toNumber(item.sgstAmount),
      igstAmount: toNumber(item.igstAmount),
    })),
    events: order.events.map((event) => ({
      id: event.id,
      status: event.status,
      message: event.message,
      createdAt: event.createdAt,
    })),
    payments: order.payments.map(serializePayment),
    ...(options.admin && order.user ? { customer: order.user } : {}),
  };
}

async function generateUniqueOrderNumber(): Promise<string> {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const candidate = generateOrderNumber();
    const exists = await prisma.order.findUnique({ where: { orderNumber: candidate } });
    if (!exists) return candidate;
  }
  throw ApiError.badRequest("Could not allocate an order number. Please try again.");
}

interface Line {
  variantId: string;
  quantity: number;
}

export async function createOrder(userId: string, input: CreateOrderInput) {
  if (input.paymentMethod === "razorpay" && !razorpayEnabled && isProd) {
    throw new ApiError(
      503,
      "Online payment is not configured on this store yet. Please choose Cash on Delivery or contact the shop.",
    );
  }

  let addressSnapshot: {
    label?: string | null;
    fullName: string;
    phone: string;
    addressLine1: string;
    addressLine2?: string | null;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  let billingSnapshot: Prisma.InputJsonValue | undefined;
  let savedAddressId: string | undefined;

  if (input.addressId) {
    const address = await prisma.address.findUnique({ where: { id: input.addressId } });
    if (!address || address.userId !== userId) throw ApiError.notFound("Delivery address not found");
    savedAddressId = address.id;
    const snapshot = {
      label: address.label,
      fullName: address.fullName,
      phone: address.phone,
      addressLine1: address.addressLine1,
      addressLine2: address.addressLine2,
      city: address.city,
      state: address.state,
      postalCode: address.postalCode,
      country: address.country,
    };
    addressSnapshot = snapshot;
    billingSnapshot = snapshot;
  } else if (input.shippingAddress) {
    const snapshot = {
      label: input.shippingAddress.label || "Home",
      fullName: input.shippingAddress.fullName,
      phone: input.shippingAddress.phone,
      addressLine1: input.shippingAddress.addressLine1,
      addressLine2: input.shippingAddress.addressLine2 || null,
      city: input.shippingAddress.city,
      state: input.shippingAddress.state,
      postalCode: input.shippingAddress.postalCode,
      country: input.shippingAddress.country,
    };
    addressSnapshot = snapshot;
    billingSnapshot = snapshot;
  } else if (input.deliveryMethod === "pickup") {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, phone: true },
    });
    const snapshot = {
      label: "Store Pickup",
      fullName: user?.name || "Customer",
      phone: user?.phone || STORE_CONFIG.phone,
      addressLine1: STORE_CONFIG.addressLine,
      addressLine2: STORE_CONFIG.plusCode,
      city: STORE_CONFIG.city,
      state: STORE_CONFIG.state,
      postalCode: STORE_CONFIG.pincode,
      country: STORE_CONFIG.country,
    };
    addressSnapshot = snapshot;
    billingSnapshot = snapshot;
  } else {
    throw ApiError.badRequest("A delivery address is required");
  }

  const order = await prisma.$transaction(
    async (tx) => {
      const cart = await tx.cart.findUnique({
        where: { userId },
        include: { items: true },
      });

      let lines: Line[] = [];
      let cartId: string | null = null;

      if (input.items?.length) {
        const merged = new Map<string, number>();
        for (const item of input.items) {
          merged.set(item.variantId, (merged.get(item.variantId) ?? 0) + item.quantity);
        }
        lines = Array.from(merged.entries()).map(([variantId, quantity]) => ({ variantId, quantity }));
      } else {
        if (!cart || cart.items.length === 0) throw ApiError.badRequest("Your cart is empty");
        cartId = cart.id;
        lines = cart.items.map((item) => ({ variantId: item.variantId, quantity: item.quantity }));
      }

      const variants = await tx.productVariant.findMany({
        where: { id: { in: lines.map((l) => l.variantId) } },
        include: {
          inventory: true,
          product: { include: { images: { take: 1, orderBy: { displayOrder: "asc" } } } },
        },
      });

      if (variants.length !== lines.length) throw ApiError.badRequest("Some cart items are no longer available");

      let subtotal = 0;
      const lineDetails = lines.map((line) => {
        const variant = variants.find((v) => v.id === line.variantId)!;
        if (!variant.isActive || !variant.product.isActive) {
          throw ApiError.conflict(`${variant.product.name} is no longer available`);
        }
        const available = variant.inventory
          ? variant.inventory.quantity - variant.inventory.reservedQuantity
          : 0;
        if (available < line.quantity) {
          throw ApiError.conflict(
            `Only ${Math.max(0, available)} unit(s) of ${variant.product.name} (${variant.size}/${variant.color}) remain`,
          );
        }
        const unitPrice = roundMoney(
          toNumber(variant.product.price) + toNumber(variant.priceAdjustment),
        );
        const totalPrice = roundMoney(unitPrice * line.quantity);
        subtotal = roundMoney(subtotal + totalPrice);
        if (!variant.product.images.length) {
          // images are optional; no action needed
        }
        return { ...line, variant, unitPrice, totalPrice };
      });

      let discount = 0;
      let couponCode: string | null = null;
      if (input.couponCode) {
        const evaluation = await evaluateCoupon(input.couponCode, subtotal, userId, tx);
        discount = evaluation.discount;
        couponCode = evaluation.code;
      }

      const settingsRows = await tx.storeSetting.findMany({
        where: {
          key: {
            in: ["codMaxOrderValue", "freeShippingThreshold", "bookingAdvancePercent"],
          },
        },
      });
      const settingsMap = Object.fromEntries(settingsRows.map((r) => [r.key, r.value]));
      const codMax = Number(settingsMap.codMaxOrderValue) || STORE_CONFIG.commerce.codMaxOrderValue;
      const freeThreshold =
        Number(settingsMap.freeShippingThreshold) ||
        STORE_CONFIG.commerce.freeAccessoryShippingThreshold;
      const advancePercent =
        Number(settingsMap.bookingAdvancePercent) || STORE_CONFIG.commerce.bookingAdvancePercent;

      const shipping = computeShipping(subtotal, input.deliveryMethod, freeThreshold);
      const total = roundMoney(subtotal - discount + shipping.charge);
      if (total < 0) throw ApiError.badRequest("Invalid order total");

      const isCod = input.paymentMethod === "cod";
      const isPickup = input.deliveryMethod === "pickup";

      if (isCod && total > codMax && !isPickup) {
        throw ApiError.badRequest(
          `Cash on Delivery is available up to ₹${codMax.toLocaleString("en-IN")}. For bicycles above ₹${codMax.toLocaleString("en-IN")}, please pay online, choose a ${advancePercent}% Booking Advance, or select Free Ready-to-Ride Pickup in Pollachi.`,
        );
      }

      // Compute GST breakdown (MRP inclusive of GST)
      const intraState = isIntraStateOrder(addressSnapshot.state, input.deliveryMethod);
      const discountRatio = subtotal > 0 ? Math.max(0, subtotal - discount) / subtotal : 1;
      let orderCgst = 0;
      let orderSgst = 0;
      let orderIgst = 0;

      const gstItems = lineDetails.map((line) => {
        const hsnCode = line.variant.product.hsnCode || STORE_CONFIG.commerce.defaultHsnBicycle;
        const gstRate = toNumber(line.variant.product.gstRate) || STORE_CONFIG.commerce.defaultGstRate;
        const discountedLineTotal = roundMoney(line.totalPrice * discountRatio);
        const gst = computeLineGst(discountedLineTotal, gstRate, intraState);
        orderCgst = roundMoney(orderCgst + gst.cgstAmount);
        orderSgst = roundMoney(orderSgst + gst.sgstAmount);
        orderIgst = roundMoney(orderIgst + gst.igstAmount);
        return { ...line, hsnCode, gstRate, gst };
      });
      const orderTaxAmount = roundMoney(orderCgst + orderSgst + orderIgst);

      const isBookingAdvance = !isCod && Boolean(input.isBookingAdvance) && total > codMax;
      const payableNow = isBookingAdvance
        ? roundMoney((total * advancePercent) / 100)
        : isCod
          ? 0
          : total;
      const advancePaid = !isCod && isBookingAdvance ? payableNow : 0;
      const balanceDue = isBookingAdvance ? roundMoney(total - payableNow) : isCod ? total : 0;

      const orderNumber = await generateUniqueOrderNumber();
      const orderCount = await tx.order.count();
      const invoiceNumber = `MCS-INV-${new Date().getFullYear()}-${String(orderCount + 1).padStart(4, "0")}`;
      const estimated = deliveryDate(shipping.estimatedDays);

      const created = await tx.order.create({
        data: {
          userId,
          orderNumber,
          invoiceNumber,
          invoiceDate: new Date(),
          status: isCod ? "CONFIRMED" : "PENDING",
          paymentStatus: "PENDING",
          paymentMethod: isCod ? "COD" : "RAZORPAY",
          subtotal: new Prisma.Decimal(subtotal),
          discount: new Prisma.Decimal(discount),
          shippingCharge: new Prisma.Decimal(shipping.charge),
          taxAmount: new Prisma.Decimal(orderTaxAmount),
          cgstAmount: new Prisma.Decimal(orderCgst),
          sgstAmount: new Prisma.Decimal(orderSgst),
          igstAmount: new Prisma.Decimal(orderIgst),
          total: new Prisma.Decimal(total),
          isB2B: Boolean(input.isB2B),
          buyerCompanyName: input.isB2B ? input.buyerCompanyName || null : null,
          buyerGstin: input.isB2B ? input.buyerGstin || null : null,
          isBookingAdvance,
          advancePaid: new Prisma.Decimal(advancePaid),
          balanceDue: new Prisma.Decimal(balanceDue),
          couponCode,
          shippingAddressSnapshot: addressSnapshot as Prisma.InputJsonValue,
          billingAddressSnapshot: billingSnapshot,
          deliveryMethod: shipping.method,
          customerNote: input.customerNote || null,
          estimatedDeliveryAt: estimated,
          ...(isCod ? { confirmedAt: new Date() } : {}),
          items: {
            create: gstItems.map((line) => ({
              productId: line.variant.productId,
              variantId: line.variantId,
              productNameSnapshot: line.variant.product.name,
              productSlugSnapshot: line.variant.product.slug,
              imageSnapshot: line.variant.product.images[0]?.imageUrl ?? null,
              skuSnapshot: line.variant.sku,
              variantSnapshot: `${line.variant.size} · ${line.variant.color}`,
              quantity: line.quantity,
              unitPrice: new Prisma.Decimal(line.unitPrice),
              totalPrice: new Prisma.Decimal(line.totalPrice),
              hsnCodeSnapshot: line.hsnCode,
              gstRateSnapshot: new Prisma.Decimal(line.gstRate),
              taxableValue: new Prisma.Decimal(line.gst.taxableValue),
              cgstAmount: new Prisma.Decimal(line.gst.cgstAmount),
              sgstAmount: new Prisma.Decimal(line.gst.sgstAmount),
              igstAmount: new Prisma.Decimal(line.gst.igstAmount),
            })),
          },
          events: {
            create: [
              {
                status: isCod ? "CONFIRMED" : "PENDING",
                message: isCod
                  ? isPickup
                    ? "Order reserved for Free Ready-to-Ride Pickup (Pay at Store)."
                    : "Order placed with Cash on Delivery."
                  : isBookingAdvance
                    ? `Order placed. Awaiting ${advancePercent}% booking advance payment online.`
                    : "Order placed. Awaiting online payment.",
                createdBy: "SYSTEM",
              },
            ],
          },
          payments: {
            create: {
              provider: isCod ? "COD" : "RAZORPAY",
              amount: new Prisma.Decimal(isCod ? total : payableNow),
              currency: "INR",
              status: "PENDING",
            },
          },
        },
      });

      for (const line of lineDetails) {
        const decremented = await tx.inventory.updateMany({
          where: { variantId: line.variantId, quantity: { gte: line.quantity } },
          data: { quantity: { decrement: line.quantity } },
        });
        if (decremented.count === 0) {
          throw ApiError.conflict(
            `${line.variant.product.name} just sold out. Please update your cart.`,
          );
        }
        await tx.inventoryMovement.create({
          data: {
            variantId: line.variantId,
            changeAmount: -line.quantity,
            reason: "SALE",
            referenceId: created.id,
            note: `Order ${created.orderNumber}`,
          },
        });
      }

      if (couponCode) {
        await tx.coupon.update({
          where: { code: couponCode },
          data: { usedCount: { increment: 1 } },
        });
      }

      if (cartId) {
        await tx.cartItem.deleteMany({ where: { cartId } });
      }

      if (input.saveAddress && input.shippingAddress && !savedAddressId) {
        const count = await tx.address.count({ where: { userId } });
        await tx.address.create({
          data: {
            userId,
            label: input.shippingAddress.label || "Home",
            fullName: input.shippingAddress.fullName,
            phone: input.shippingAddress.phone,
            addressLine1: input.shippingAddress.addressLine1,
            addressLine2: input.shippingAddress.addressLine2 || null,
            city: input.shippingAddress.city,
            state: input.shippingAddress.state,
            postalCode: input.shippingAddress.postalCode,
            country: input.shippingAddress.country,
            isDefault: count === 0,
          },
        });
      }

      return created;
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );

  const full = await getOrderByIdInternal(order.id);
  if (full) {
    const user = full.user;
    if (user) {
      void sendMail({
        to: user.email,
        subject: `Order ${full.orderNumber} confirmed — ${STORE_CONFIG.storeName}`,
        html: emailTemplates.orderConfirmation(
          user.name,
          full.orderNumber,
          `₹${toNumber(full.total).toLocaleString("en-IN")}`,
        ),
      });
    }
  }

  return serializeOrder(full as OrderFull);
}

async function getOrderByIdInternal(id: string) {
  return prisma.order.findUnique({ where: { id }, include: orderInclude });
}

export async function getOrderForUser(userId: string, id: string) {
  const order = await prisma.order.findUnique({ where: { id }, include: orderInclude });
  if (!order || order.userId !== userId) throw ApiError.notFound("Order not found");
  return serializeOrder(order as OrderFull);
}

export async function listOrdersForUser(userId: string, page: number, limit: number) {
  const [items, total] = await prisma.$transaction([
    prisma.order.findMany({
      where: { userId },
      include: orderInclude,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.order.count({ where: { userId } }),
  ]);
  return {
    items: items.map((order) => serializeOrder(order as OrderFull)),
    meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function cancelOrder(userId: string, id: string, reason?: string) {
  const order = await prisma.order.findUnique({ where: { id }, include: orderInclude });
  if (!order || order.userId !== userId) throw ApiError.notFound("Order not found");
  if (!["PENDING", "CONFIRMED", "PROCESSING"].includes(order.status)) {
    throw ApiError.badRequest("This order can no longer be cancelled. Please contact support.");
  }

  const paidPayment = order.payments.find((p) => p.status === "PAID");
  let refundSucceeded = false;
  if (paidPayment && paidPayment.provider === "RAZORPAY" && paidPayment.providerPaymentId && razorpayEnabled) {
    try {
      await refundPayment(
        paidPayment.providerPaymentId,
        Math.round(toNumber(paidPayment.amount) * 100),
        { orderNumber: order.orderNumber, reason: reason || "Customer cancellation" },
      );
      refundSucceeded = true;
    } catch (err) {
      throw new ApiError(
        502,
        "We could not process the automatic refund right now. Please contact support — your order has not been cancelled.",
      );
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    for (const item of order.items) {
      if (item.variantId) {
        const inventory = await tx.inventory.findUnique({ where: { variantId: item.variantId } });
        if (inventory) {
          await tx.inventory.update({
            where: { variantId: item.variantId },
            data: { quantity: { increment: item.quantity } },
          });
          await tx.inventoryMovement.create({
            data: {
              variantId: item.variantId,
              changeAmount: item.quantity,
              reason: "RETURN",
              referenceId: order.id,
              note: `Cancellation ${order.orderNumber}`,
            },
          });
        }
      }
    }

    await tx.orderEvent.create({
      data: {
        orderId: order.id,
        status: "CANCELLED",
        message: reason
          ? `Order cancelled by customer. Reason: ${reason}`
          : "Order cancelled by customer.",
        createdBy: "CUSTOMER",
      },
    });

    if (refundSucceeded) {
      await tx.payment.updateMany({
        where: { orderId: order.id, status: "PAID" },
        data: { status: "REFUNDED" },
      });
    }

    return tx.order.update({
      where: { id: order.id },
      data: {
        status: "CANCELLED",
        cancelledAt: new Date(),
        cancellationReason: reason || "Customer cancellation",
        ...(refundSucceeded ? { paymentStatus: "REFUNDED" } : {}),
      },
      include: orderInclude,
    });
  });

  return serializeOrder(updated as OrderFull);
}

export async function listAllOrders(query: {
  page?: number;
  limit?: number;
  status?: string;
  paymentStatus?: string;
  search?: string;
  from?: Date;
  to?: Date;
}) {
  const { page, limit } = pagination(query.page, query.limit, 100);
  const where: Prisma.OrderWhereInput = {};
  if (query.status) where.status = query.status as OrderStatus;
  if (query.paymentStatus) where.paymentStatus = query.paymentStatus as PaymentStatus;
  if (query.from || query.to) {
    where.createdAt = {
      ...(query.from ? { gte: query.from } : {}),
      ...(query.to ? { lte: query.to } : {}),
    };
  }
  if (query.search) {
    const q = query.search;
    where.OR = [
      { orderNumber: { contains: q, mode: "insensitive" } },
      { user: { email: { contains: q, mode: "insensitive" } } },
      { user: { name: { contains: q, mode: "insensitive" } } },
    ];
  }

  const [items, total] = await prisma.$transaction([
    prisma.order.findMany({
      where,
      include: orderInclude,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.order.count({ where }),
  ]);

  return {
    items: items.map((order) => serializeOrder(order as OrderFull, { admin: true })),
    meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function getOrderForAdmin(id: string) {
  const order = await prisma.order.findUnique({ where: { id }, include: orderInclude });
  if (!order) throw ApiError.notFound("Order not found");
  return serializeOrder(order as OrderFull, { admin: true });
}

export async function updateOrderStatus(
  adminId: string,
  id: string,
  status: OrderStatus,
  message?: string,
) {
  const order = await prisma.order.findUnique({ where: { id }, include: orderInclude });
  if (!order) throw ApiError.notFound("Order not found");
  if (order.status === status) throw ApiError.badRequest(`Order is already ${status}`);

  const allowed = ORDER_STATUS_FLOW[order.status] ?? [];
  if (!allowed.includes(status)) {
    throw ApiError.badRequest(`Cannot change order status from ${order.status} to ${status}`);
  }

  if (status === "REFUNDED" && order.paymentStatus !== "PAID" && order.paymentStatus !== "REFUNDED") {
    throw ApiError.badRequest("Only paid orders can be marked as refunded");
  }

  const data: Prisma.OrderUpdateInput = {
    status,
    ...(status === "CONFIRMED" ? { confirmedAt: new Date() } : {}),
    ...(status === "SHIPPED" ? { shippedAt: new Date() } : {}),
    ...(status === "DELIVERED" ? { deliveredAt: new Date(), paymentStatus: order.paymentMethod === "COD" ? "PAID" : order.paymentStatus } : {}),
    ...(status === "CANCELLED" ? { cancelledAt: new Date() } : {}),
    ...(status === "REFUNDED" ? { paymentStatus: "REFUNDED" } : {}),
  };

  if (status === "CANCELLED") {
    // Restore stock for admin cancellation
    await prisma.$transaction(async (tx) => {
      for (const item of order.items) {
        if (item.variantId) {
          await tx.inventory.updateMany({
            where: { variantId: item.variantId },
            data: { quantity: { increment: item.quantity } },
          });
          await tx.inventoryMovement.create({
            data: {
              variantId: item.variantId,
              changeAmount: item.quantity,
              reason: "RETURN",
              referenceId: order.id,
              note: `Admin cancellation ${order.orderNumber}`,
            },
          });
        }
      }
    });
  }

  await prisma.order.update({ where: { id }, data });
  await prisma.orderEvent.create({
    data: {
      orderId: id,
      status,
      message: message || `Status updated to ${status} by the shop.`,
      createdBy: adminId,
    },
  });

  if (status === "SHIPPED") {
    void sendMail({
      to: order.user.email,
      subject: `Order ${order.orderNumber} has shipped`,
      html: emailTemplates.orderShipped(order.user.name, order.orderNumber, order.trackingNumber),
    });
  }

  return getOrderForAdmin(id);
}

export async function updateTracking(
  id: string,
  input: { trackingNumber?: string; carrier?: string; estimatedDeliveryAt?: Date | null },
) {
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) throw ApiError.notFound("Order not found");
  const updated = await prisma.order.update({
    where: { id },
    data: {
      ...(input.trackingNumber !== undefined ? { trackingNumber: input.trackingNumber || null } : {}),
      ...(input.carrier !== undefined ? { carrier: input.carrier || null } : {}),
      ...(input.estimatedDeliveryAt !== undefined
        ? { estimatedDeliveryAt: input.estimatedDeliveryAt }
        : {}),
    },
    include: orderInclude,
  });
  return serializeOrder(updated as OrderFull, { admin: true });
}

export async function refundOrder(adminId: string, id: string) {
  const order = await prisma.order.findUnique({ where: { id }, include: orderInclude });
  if (!order) throw ApiError.notFound("Order not found");
  const payment = order.payments.find((p) => p.status === "PAID" && p.provider === "RAZORPAY");
  if (!payment || !payment.providerPaymentId) {
    throw ApiError.badRequest("No captured Razorpay payment is available to refund");
  }
  if (!razorpayEnabled) {
    throw ApiError.badRequest("Razorpay is not configured. Process the refund in the Razorpay dashboard.");
  }
  if (order.paymentStatus === "REFUNDED") throw ApiError.badRequest("Order is already refunded");

  await refundPayment(
    payment.providerPaymentId,
    Math.round(toNumber(payment.amount) * 100),
    { orderNumber: order.orderNumber },
  );

  await prisma.$transaction([
    prisma.payment.update({ where: { id: payment.id }, data: { status: "REFUNDED" } }),
    prisma.order.update({
      where: { id },
      data: { paymentStatus: "REFUNDED", status: "REFUNDED" },
    }),
    prisma.orderEvent.create({
      data: {
        orderId: id,
        status: "REFUNDED",
        message: "Payment refunded through Razorpay.",
        createdBy: adminId,
      },
    }),
  ]);

  return getOrderForAdmin(id);
}

export async function orderStats() {
  const [pending, processing, shipped] = await Promise.all([
    prisma.order.count({ where: { status: "PENDING" } }),
    prisma.order.count({ where: { status: "PROCESSING" } }),
    prisma.order.count({ where: { status: "SHIPPED" } }),
  ]);
  return { pending, processing, shipped };
}

export const SHIPPING_CONFIG = SHIPPING;
