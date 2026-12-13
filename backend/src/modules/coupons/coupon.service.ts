import { Coupon, DiscountType, Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../middleware/errorHandler";
import { roundMoney } from "../../utils/money";
import { z } from "zod";
import type { couponCreateSchema, couponUpdateSchema } from "../../validators/coupon.validators";

type CreateInput = z.infer<typeof couponCreateSchema>;
type UpdateInput = z.infer<typeof couponUpdateSchema>;

export interface CouponEvaluation {
  coupon: Coupon;
  discount: number;
  code: string;
}

export function serializeCoupon(coupon: Coupon) {
  return {
    id: coupon.id,
    code: coupon.code,
    description: coupon.description,
    discountType: coupon.discountType,
    discountValue: Number(coupon.discountValue),
    minimumOrderValue: Number(coupon.minimumOrderValue),
    maximumDiscount: coupon.maximumDiscount ? Number(coupon.maximumDiscount) : null,
    usageLimit: coupon.usageLimit,
    perUserLimit: coupon.perUserLimit,
    usedCount: coupon.usedCount,
    startsAt: coupon.startsAt,
    expiresAt: coupon.expiresAt,
    isActive: coupon.isActive,
    createdAt: coupon.createdAt,
  };
}

export async function evaluateCoupon(
  code: string,
  subtotal: number,
  userId?: string,
  client: Prisma.TransactionClient | typeof prisma = prisma,
): Promise<CouponEvaluation> {
  const coupon = await client.coupon.findUnique({ where: { code: code.trim().toUpperCase() } });
  if (!coupon || !coupon.isActive) throw ApiError.badRequest("This coupon is not valid");

  const now = new Date();
  if (coupon.startsAt && coupon.startsAt > now) throw ApiError.badRequest("This coupon is not active yet");
  if (coupon.expiresAt && coupon.expiresAt < now) throw ApiError.badRequest("This coupon has expired");
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    throw ApiError.badRequest("This coupon has reached its usage limit");
  }
  if (subtotal < Number(coupon.minimumOrderValue)) {
    throw ApiError.badRequest(
      `This coupon requires a minimum order of ₹${Number(coupon.minimumOrderValue).toLocaleString("en-IN")}`,
    );
  }

  if (userId && coupon.perUserLimit) {
    const used = await client.order.count({
      where: {
        userId,
        couponCode: coupon.code,
        status: { notIn: ["CANCELLED", "REFUNDED"] },
      },
    });
    if (used >= coupon.perUserLimit) {
      throw ApiError.badRequest("You have already used this coupon the maximum number of times");
    }
  }

  let discount =
    coupon.discountType === DiscountType.PERCENTAGE
      ? (subtotal * Number(coupon.discountValue)) / 100
      : Number(coupon.discountValue);

  if (coupon.maximumDiscount !== null) {
    discount = Math.min(discount, Number(coupon.maximumDiscount));
  }
  discount = Math.min(discount, subtotal);
  discount = roundMoney(discount);

  return { coupon, discount, code: coupon.code };
}

export async function validateCoupon(input: { code: string; subtotal: number; userId?: string }) {
  const { coupon, discount } = await evaluateCoupon(input.code, input.subtotal, input.userId);
  return {
    code: coupon.code,
    description: coupon.description,
    discount,
    discountType: coupon.discountType,
    discountValue: Number(coupon.discountValue),
    message: `Coupon applied — you save ₹${discount.toLocaleString("en-IN")}`,
  };
}

export async function listCoupons() {
  const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: "desc" } });
  return coupons.map(serializeCoupon);
}

export async function createCoupon(input: CreateInput) {
  const existing = await prisma.coupon.findUnique({ where: { code: input.code } });
  if (existing) throw ApiError.conflict("A coupon with this code already exists");
  const coupon = await prisma.coupon.create({
    data: {
      code: input.code,
      description: input.description,
      discountType: input.discountType,
      discountValue: new Prisma.Decimal(input.discountValue),
      minimumOrderValue: new Prisma.Decimal(input.minimumOrderValue),
      maximumDiscount: input.maximumDiscount ? new Prisma.Decimal(input.maximumDiscount) : null,
      usageLimit: input.usageLimit ?? null,
      perUserLimit: input.perUserLimit ?? 1,
      startsAt: input.startsAt ?? null,
      expiresAt: input.expiresAt ?? null,
      isActive: input.isActive,
    },
  });
  return serializeCoupon(coupon);
}

export async function updateCoupon(id: string, input: UpdateInput) {
  const existing = await prisma.coupon.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound("Coupon not found");
  if (input.code && input.code !== existing.code) {
    const clash = await prisma.coupon.findUnique({ where: { code: input.code } });
    if (clash) throw ApiError.conflict("A coupon with this code already exists");
  }
  const coupon = await prisma.coupon.update({
    where: { id },
    data: {
      ...(input.code !== undefined ? { code: input.code } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.discountType !== undefined ? { discountType: input.discountType } : {}),
      ...(input.discountValue !== undefined
        ? { discountValue: new Prisma.Decimal(input.discountValue) }
        : {}),
      ...(input.minimumOrderValue !== undefined
        ? { minimumOrderValue: new Prisma.Decimal(input.minimumOrderValue) }
        : {}),
      ...(input.maximumDiscount !== undefined
        ? { maximumDiscount: input.maximumDiscount ? new Prisma.Decimal(input.maximumDiscount) : null }
        : {}),
      ...(input.usageLimit !== undefined ? { usageLimit: input.usageLimit ?? null } : {}),
      ...(input.perUserLimit !== undefined ? { perUserLimit: input.perUserLimit ?? null } : {}),
      ...(input.startsAt !== undefined ? { startsAt: input.startsAt } : {}),
      ...(input.expiresAt !== undefined ? { expiresAt: input.expiresAt } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
  });
  return serializeCoupon(coupon);
}

export async function deleteCoupon(id: string) {
  const existing = await prisma.coupon.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound("Coupon not found");
  await prisma.coupon.delete({ where: { id } });
  return true;
}
