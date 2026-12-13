import { prisma } from "../../config/prisma";
import { ApiError } from "../../middleware/errorHandler";
import { z } from "zod";
import type { reviewCreateSchema, reviewUpdateSchema } from "../../validators/review.validators";

type CreateInput = z.infer<typeof reviewCreateSchema>;
type UpdateInput = z.infer<typeof reviewUpdateSchema>;

export async function listProductReviews(productId: string) {
  const [reviews, aggregate, distribution] = await Promise.all([
    prisma.review.findMany({
      where: { productId, isApproved: true },
      include: { user: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.review.aggregate({
      where: { productId, isApproved: true },
      _avg: { rating: true },
      _count: { rating: true },
    }),
    prisma.review.groupBy({
      by: ["rating"],
      where: { productId, isApproved: true },
      _count: { rating: true },
    }),
  ]);

  return {
    summary: {
      average: Math.round((aggregate._avg.rating ?? 0) * 10) / 10,
      count: aggregate._count.rating,
      distribution: [5, 4, 3, 2, 1].map((star) => ({
        star,
        count: distribution.find((d) => d.rating === star)?._count.rating ?? 0,
      })),
    },
    reviews: reviews.map((review) => ({
      id: review.id,
      rating: review.rating,
      title: review.title,
      comment: review.comment,
      isVerifiedPurchase: review.isVerifiedPurchase,
      createdAt: review.createdAt,
      author: review.user.name.split(" ")[0],
    })),
  };
}

export async function createReview(userId: string, input: CreateInput) {
  const product = await prisma.product.findUnique({ where: { id: input.productId } });
  if (!product || !product.isActive) throw ApiError.notFound("Bicycle not found");

  const existing = await prisma.review.findUnique({
    where: { userId_productId: { userId, productId: input.productId } },
  });
  if (existing) throw ApiError.conflict("You have already reviewed this bicycle");

  const deliveredOrder = await prisma.order.findFirst({
    where: {
      userId,
      status: "DELIVERED",
      items: { some: { productId: input.productId } },
    },
    orderBy: { createdAt: "desc" },
  });

  const review = await prisma.review.create({
    data: {
      userId,
      productId: input.productId,
      orderId: deliveredOrder?.id,
      rating: input.rating,
      title: input.title,
      comment: input.comment,
      isVerifiedPurchase: Boolean(deliveredOrder),
      isApproved: true,
    },
  });
  return review;
}

export async function updateReview(userId: string, id: string, input: UpdateInput) {
  const review = await prisma.review.findUnique({ where: { id } });
  if (!review || review.userId !== userId) throw ApiError.notFound("Review not found");
  return prisma.review.update({
    where: { id },
    data: {
      ...(input.rating !== undefined ? { rating: input.rating } : {}),
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.comment !== undefined ? { comment: input.comment } : {}),
    },
  });
}

export async function deleteReview(userId: string, id: string) {
  const review = await prisma.review.findUnique({ where: { id } });
  if (!review || review.userId !== userId) throw ApiError.notFound("Review not found");
  await prisma.review.delete({ where: { id } });
  return true;
}

export async function listAllReviews(query: { page?: number; limit?: number; status?: string; search?: string }) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const where = {
    ...(query.status === "approved" ? { isApproved: true } : {}),
    ...(query.status === "pending" ? { isApproved: false } : {}),
    ...(query.search
      ? {
          OR: [
            { comment: { contains: query.search, mode: "insensitive" as const } },
            { product: { name: { contains: query.search, mode: "insensitive" as const } } },
            { user: { name: { contains: query.search, mode: "insensitive" as const } } },
          ],
        }
      : {}),
  };

  const [items, total] = await prisma.$transaction([
    prisma.review.findMany({
      where,
      include: {
        user: { select: { name: true, email: true } },
        product: { select: { id: true, name: true, slug: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.review.count({ where }),
  ]);

  return {
    items,
    meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function moderateReview(id: string, isApproved: boolean) {
  const review = await prisma.review.findUnique({ where: { id } });
  if (!review) throw ApiError.notFound("Review not found");
  return prisma.review.update({ where: { id }, data: { isApproved } });
}

export async function adminDeleteReview(id: string) {
  const review = await prisma.review.findUnique({ where: { id } });
  if (!review) throw ApiError.notFound("Review not found");
  await prisma.review.delete({ where: { id } });
  return true;
}
