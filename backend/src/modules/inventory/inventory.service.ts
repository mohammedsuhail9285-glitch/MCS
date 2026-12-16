import { prisma } from "../../config/prisma";
import { ApiError } from "../../middleware/errorHandler";
import { toNumber } from "../../utils/money";

export async function listInventory(query: {
  page?: number;
  limit?: number;
  search?: string;
  lowStock?: boolean;
  outOfStock?: boolean;
}) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));

  const where = {
    ...(query.lowStock ? { quantity: { lte: 3 } } : {}),
    ...(query.outOfStock ? { quantity: { lte: 0 } } : {}),
    ...(query.search
      ? {
          variant: {
            OR: [
              { sku: { contains: query.search, mode: "insensitive" as const } },
              { product: { name: { contains: query.search, mode: "insensitive" as const } } },
            ],
          },
        }
      : {}),
  };

  const [items, total] = await prisma.$transaction([
    prisma.inventory.findMany({
      where,
      include: {
        variant: {
          include: {
            product: { select: { id: true, name: true, slug: true, sku: true, category: { select: { name: true } } } },
          },
        },
      },
      orderBy: { quantity: "asc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.inventory.count({ where }),
  ]);

  return {
    items: items.map((inv) => ({
      id: inv.id,
      variantId: inv.variantId,
      quantity: inv.quantity,
      reservedQuantity: inv.reservedQuantity,
      available: Math.max(0, inv.quantity - inv.reservedQuantity),
      lowStockThreshold: inv.lowStockThreshold,
      updatedAt: inv.updatedAt,
      variant: {
        id: inv.variant.id,
        size: inv.variant.size,
        color: inv.variant.color,
        colorHex: inv.variant.colorHex,
        sku: inv.variant.sku,
        isActive: inv.variant.isActive,
        priceAdjustment: toNumber(inv.variant.priceAdjustment),
        product: inv.variant.product,
      },
    })),
    meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function adjustStock(
  variantId: string,
  change: number,
  reason: "RESTOCK" | "SALE" | "RETURN" | "ADJUSTMENT" | "RESERVATION" | "RELEASE",
  note?: string,
  adminId?: string,
) {
  const variant = await prisma.productVariant.findUnique({
    where: { id: variantId },
    include: { inventory: true, product: true },
  });
  if (!variant) throw ApiError.notFound("Variant not found");

  const current = variant.inventory?.quantity ?? 0;
  const next = current + change;
  if (next < 0) throw ApiError.badRequest(`Only ${current} units are in stock`);

  const result = await prisma.$transaction(async (tx) => {
    const inventory = await tx.inventory.upsert({
      where: { variantId },
      create: { variantId, quantity: next },
      update: { quantity: next },
    });
    const movement = await tx.inventoryMovement.create({
      data: {
        variantId,
        changeAmount: change,
        reason,
        note: note || `Stock adjusted by ${change > 0 ? "+" : ""}${change}`,
        referenceId: adminId,
      },
    });
    return { inventory, movement };
  });

  return {
    variantId,
    product: variant.product.name,
    previousQuantity: current,
    quantity: result.inventory.quantity,
    movementId: result.movement.id,
  };
}

export async function listMovements(query: { page?: number; limit?: number; variantId?: string }) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 30));
  const where = query.variantId ? { variantId: query.variantId } : {};

  const [items, total] = await prisma.$transaction([
    prisma.inventoryMovement.findMany({
      where,
      include: {
        variant: {
          include: { product: { select: { name: true, sku: true } } },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.inventoryMovement.count({ where }),
  ]);

  return {
    items,
    meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function lowStockCount() {
  return prisma.inventory.count({ where: { quantity: { lte: 3 } } });
}
