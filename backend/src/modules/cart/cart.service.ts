import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../middleware/errorHandler";
import { toNumber } from "../../utils/money";

const cartInclude = {
  items: {
    include: {
      variant: {
        include: {
          inventory: true,
          product: {
            include: {
              images: { orderBy: { displayOrder: "asc" as const }, take: 1 },
              category: { select: { name: true, slug: true } },
            },
          },
        },
      },
    },
    orderBy: { createdAt: "asc" as const },
  },
} satisfies Prisma.CartInclude;

export type CartWithItems = Prisma.CartGetPayload<{ include: typeof cartInclude }>;

export async function ensureCart(userId: string) {
  const existing = await prisma.cart.findUnique({ where: { userId } });
  if (existing) return existing;
  return prisma.cart.create({ data: { userId } });
}

export function serializeCart(cart: CartWithItems) {
  const items = cart.items.map((item) => {
    const { variant } = item;
    const product = variant.product;
    const basePrice = toNumber(product.price);
    const unitPrice = basePrice + toNumber(variant.priceAdjustment);
    const stock = variant.inventory
      ? Math.max(0, variant.inventory.quantity - variant.inventory.reservedQuantity)
      : 0;
    return {
      id: item.id,
      quantity: item.quantity,
      unitPrice,
      lineTotal: Math.round(unitPrice * item.quantity * 100) / 100,
      stock,
      available: variant.isActive && product.isActive && stock > 0,
      variant: {
        id: variant.id,
        size: variant.size,
        color: variant.color,
        colorHex: variant.colorHex,
        sku: variant.sku,
        priceAdjustment: toNumber(variant.priceAdjustment),
      },
      product: {
        id: product.id,
        name: product.name,
        slug: product.slug,
        price: basePrice,
        image: product.images[0]?.imageUrl ?? null,
        category: product.category,
      },
    };
  });

  const subtotal = Math.round(items.reduce((sum, i) => sum + i.lineTotal, 0) * 100) / 100;
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return {
    id: cart.id,
    items,
    itemCount,
    subtotal,
    updatedAt: cart.updatedAt,
  };
}

export async function getCart(userId: string) {
  await ensureCart(userId);
  const cart = await prisma.cart.findUnique({ where: { userId }, include: cartInclude });
  return serializeCart(cart as CartWithItems);
}

export async function addToCart(userId: string, variantId: string, quantity: number) {
  await ensureCart(userId);

  const variant = await prisma.productVariant.findUnique({
    where: { id: variantId },
    include: { inventory: true, product: true },
  });
  if (!variant || !variant.isActive) throw ApiError.badRequest("This variant is not available");
  if (!variant.product.isActive) throw ApiError.badRequest("This bicycle is no longer available");

  const stock = variant.inventory
    ? Math.max(0, variant.inventory.quantity - variant.inventory.reservedQuantity)
    : 0;
  if (stock <= 0) throw ApiError.conflict("This variant is out of stock");

  const cart = await prisma.cart.findUnique({ where: { userId } });
  const existing = await prisma.cartItem.findUnique({
    where: { cartId_variantId: { cartId: cart!.id, variantId } },
  });
  const desired = (existing?.quantity ?? 0) + quantity;
  if (desired > stock) {
    throw ApiError.conflict(`Only ${stock} unit${stock === 1 ? "" : "s"} available in this variant`);
  }
  if (desired > 10) throw ApiError.badRequest("Maximum 10 units per bicycle");

  await prisma.cartItem.upsert({
    where: { cartId_variantId: { cartId: cart!.id, variantId } },
    create: { cartId: cart!.id, variantId, quantity },
    update: { quantity: desired },
  });
  await prisma.cart.update({ where: { id: cart!.id }, data: { updatedAt: new Date() } });

  return getCart(userId);
}

export async function updateCartItem(userId: string, itemId: string, quantity: number) {
  const item = await prisma.cartItem.findUnique({
    where: { id: itemId },
    include: {
      cart: true,
      variant: { include: { inventory: true, product: true } },
    },
  });
  if (!item || item.cart.userId !== userId) throw ApiError.notFound("Cart item not found");

  if (quantity === 0) {
    await prisma.cartItem.delete({ where: { id: itemId } });
    return getCart(userId);
  }

  const stock = item.variant.inventory
    ? Math.max(0, item.variant.inventory.quantity - item.variant.inventory.reservedQuantity)
    : 0;
  if (quantity > stock) {
    throw ApiError.conflict(`Only ${stock} unit${stock === 1 ? "" : "s"} available`);
  }
  if (!item.variant.isActive || !item.variant.product.isActive) {
    throw ApiError.badRequest("This bicycle is no longer available");
  }

  await prisma.cartItem.update({ where: { id: itemId }, data: { quantity } });
  return getCart(userId);
}

export async function removeCartItem(userId: string, itemId: string) {
  const item = await prisma.cartItem.findUnique({
    where: { id: itemId },
    include: { cart: true },
  });
  if (!item || item.cart.userId !== userId) throw ApiError.notFound("Cart item not found");
  await prisma.cartItem.delete({ where: { id: itemId } });
  return getCart(userId);
}

export async function clearCart(userId: string) {
  const cart = await prisma.cart.findUnique({ where: { userId } });
  if (cart) await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  return getCart(userId);
}
