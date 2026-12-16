import { prisma } from "../../config/prisma";
import { ApiError } from "../../middleware/errorHandler";
import { serializeProduct } from "../products/product.serializer";
import { productInclude } from "../../repositories/product.repository";
import { addToCart } from "../cart/cart.service";

async function ensureWishlist(userId: string) {
  const existing = await prisma.wishlist.findUnique({ where: { userId } });
  if (existing) return existing;
  return prisma.wishlist.create({ data: { userId } });
}

export async function getWishlist(userId: string) {
  await ensureWishlist(userId);
  const wishlist = await prisma.wishlist.findUnique({
    where: { userId },
    include: {
      items: {
        include: { product: { include: productInclude } },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  return {
    id: wishlist!.id,
    items: wishlist!.items.map((item) => ({
      id: item.id,
      addedAt: item.createdAt,
      product: serializeProduct(item.product),
    })),
  };
}

export async function addToWishlist(userId: string, productId: string) {
  await ensureWishlist(userId);
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || !product.isActive) throw ApiError.notFound("Bicycle not found");
  const wishlist = await prisma.wishlist.findUnique({ where: { userId } });
  await prisma.wishlistItem.upsert({
    where: { wishlistId_productId: { wishlistId: wishlist!.id, productId } },
    create: { wishlistId: wishlist!.id, productId },
    update: {},
  });
  return getWishlist(userId);
}

export async function removeFromWishlist(userId: string, productId: string) {
  const wishlist = await prisma.wishlist.findUnique({ where: { userId } });
  if (!wishlist) throw ApiError.notFound("Wishlist not found");
  await prisma.wishlistItem.deleteMany({ where: { wishlistId: wishlist.id, productId } });
  return getWishlist(userId);
}

export async function moveToCart(userId: string, productId: string, variantId: string, quantity: number) {
  const variant = await prisma.productVariant.findUnique({
    where: { id: variantId },
    include: { product: true },
  });
  if (!variant || variant.productId !== productId) {
    throw ApiError.badRequest("Selected variant does not belong to this bicycle");
  }
  const cart = await addToCart(userId, variantId, quantity);
  await removeFromWishlist(userId, productId);
  return cart;
}

export async function count(userId: string) {
  const wishlist = await prisma.wishlist.findUnique({
    where: { userId },
    include: { _count: { select: { items: true } } },
  });
  return wishlist?._count.items ?? 0;
}
