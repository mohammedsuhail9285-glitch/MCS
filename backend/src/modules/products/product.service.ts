import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../middleware/errorHandler";
import { uniqueSlug } from "../../utils/slug";
import { pagination } from "../../utils/orderNumber";
import { productInclude, ratingsFor, facets as facetsRepository } from "../../repositories/product.repository";
import { serializeProduct } from "./product.serializer";
import {
  ProductFilters,
  buildProductWhere,
  buildProductOrderBy,
} from "./product.serializer";
import { z } from "zod";
import type {
  productCreateSchema,
  productUpdateSchema,
  variantInputSchema,
} from "../../validators/product.validators";

type CreateInput = z.infer<typeof productCreateSchema>;
type UpdateInput = z.infer<typeof productUpdateSchema>;
type VariantInput = z.infer<typeof variantInputSchema>;

function splitList(value?: string | string[]): string[] | undefined {
  if (!value) return undefined;
  const arr = Array.isArray(value) ? value : value.split(",");
  const cleaned = arr.map((v) => v.trim()).filter(Boolean);
  return cleaned.length ? cleaned : undefined;
}

export function parseProductFilters(query: Record<string, unknown>): ProductFilters {
  return {
    category: typeof query.category === "string" ? query.category : undefined,
    brands: splitList(query.brand as string | string[] | undefined),
    materials: splitList(query.material as string | string[] | undefined),
    wheelSizes: splitList(query.wheelSize as string | string[] | undefined),
    brakeTypes: splitList(query.brakeType as string | string[] | undefined),
    suspensionTypes: splitList(query.suspensionType as string | string[] | undefined),
    gearCounts: splitList(query.gearCount as string | string[] | undefined)?.map(Number).filter(Number.isFinite),
    minPrice: query.minPrice !== undefined ? Number(query.minPrice) : undefined,
    maxPrice: query.maxPrice !== undefined ? Number(query.maxPrice) : undefined,
    availability: query.availability as ProductFilters["availability"],
    search: typeof query.search === "string" ? query.search : undefined,
    ids: splitList(query.ids as string | string[] | undefined),
    featured: query.featured === "true" ? true : undefined,
    newArrival: query.newArrival === "true" ? true : undefined,
    bestseller: query.bestseller === "true" ? true : undefined,
    onSale: query.onSale === "true" ? true : undefined,
  };
}

export async function listProducts(query: Record<string, unknown>, sort?: string) {
  const { page, limit } = pagination(Number(query.page), Number(query.limit));
  const filters = parseProductFilters(query);
  const where = buildProductWhere(filters);

  const [items, total] = await prisma.$transaction([
    prisma.product.findMany({
      where,
      include: productInclude,
      orderBy: buildProductOrderBy(sort),
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.product.count({ where }),
  ]);

  const ratings = await ratingsFor(items.map((p) => p.id));
  return {
    items: items.map((p) => serializeProduct(p, { rating: ratings.get(p.id) })),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getProductBySlug(slug: string) {
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      ...productInclude,
      reviews: {
        where: { isApproved: true },
        include: { user: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
        take: 20,
      },
    },
  });
  if (!product || !product.isActive) throw ApiError.notFound("Bicycle not found");

  const [aggregate, distribution] = await Promise.all([
    prisma.review.aggregate({
      where: { productId: product.id, isApproved: true },
      _avg: { rating: true },
      _count: { rating: true },
    }),
    prisma.review.groupBy({
      by: ["rating"],
      where: { productId: product.id, isApproved: true },
      _count: { rating: true },
    }),
  ]);

  const related = await prisma.product.findMany({
    where: {
      isActive: true,
      categoryId: product.categoryId,
      id: { not: product.id },
    },
    include: productInclude,
    take: 4,
    orderBy: { isBestseller: "desc" },
  });

  return {
    product: serializeProduct(product as never, {
      detail: true,
      rating: {
        average: Math.round((aggregate._avg.rating ?? 0) * 10) / 10,
        count: aggregate._count.rating,
      },
    }),
    reviewSummary: {
      summary: {
        average: Math.round((aggregate._avg.rating ?? 0) * 10) / 10,
        count: aggregate._count.rating,
        distribution: [5, 4, 3, 2, 1].map((star) => ({
          star,
          count: distribution.find((d) => d.rating === star)?._count.rating ?? 0,
        })),
      },
    },
    reviews: product.reviews.map((review) => ({
      id: review.id,
      rating: review.rating,
      title: review.title,
      comment: review.comment,
      isVerifiedPurchase: review.isVerifiedPurchase,
      createdAt: review.createdAt,
      author: review.user.name.split(" ")[0],
    })),
    related: related.map((p) => serializeProduct(p)),
  };
}

export async function suggestions(q: string) {
  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { brand: { contains: q, mode: "insensitive" } },
        { tags: { has: q.toLowerCase() } },
      ],
    },
    select: {
      name: true,
      slug: true,
      price: true,
      images: { take: 1, orderBy: { displayOrder: "asc" } },
      category: { select: { name: true, slug: true } },
    },
    take: 6,
  });
  return products.map((p) => ({
    name: p.name,
    slug: p.slug,
    price: Number(p.price),
    image: p.images[0]?.imageUrl ?? null,
    category: p.category,
  }));
}

async function ensureUniqueSku(sku: string, excludeVariantId?: string) {
  const existing = await prisma.productVariant.findFirst({
    where: { sku, ...(excludeVariantId ? { id: { not: excludeVariantId } } : {}) },
  });
  const existingProduct = await prisma.product.findUnique({ where: { sku } });
  if (existing || existingProduct) throw ApiError.conflict(`SKU "${sku}" is already in use`);
}

export async function createProduct(input: CreateInput) {
  const category = await prisma.category.findUnique({ where: { id: input.categoryId } });
  if (!category) throw ApiError.badRequest("Selected category does not exist");

  const slug = await uniqueSlug(input.slug || input.name, async (candidate) => {
    return Boolean(await prisma.product.findUnique({ where: { slug: candidate } }));
  });

  const existingSku = await prisma.product.findUnique({ where: { sku: input.sku } });
  if (existingSku) throw ApiError.conflict(`SKU "${input.sku}" is already in use`);

  const product = await prisma.$transaction(async (tx) => {
    const created = await tx.product.create({
      data: {
        name: input.name,
        slug,
        description: input.description,
        shortDescription: input.shortDescription,
        brand: input.brand,
        categoryId: input.categoryId,
        price: new Prisma.Decimal(input.price),
        compareAtPrice: input.compareAtPrice ? new Prisma.Decimal(input.compareAtPrice) : null,
        sku: input.sku,
        material: input.material,
        wheelSize: input.wheelSize,
        gearCount: input.gearCount ?? null,
        brakeType: input.brakeType,
        suspensionType: input.suspensionType,
        weight: input.weight ? new Prisma.Decimal(input.weight) : null,
        hsnCode: input.hsnCode || "87120010",
        gstRate: new Prisma.Decimal(input.gstRate ?? 5),
        isActive: input.isActive,
        isFeatured: input.isFeatured,
        isNewArrival: input.isNewArrival,
        isBestseller: input.isBestseller,
        tags: input.tags,
        images: {
          create: input.images.map((img, index) => ({
            imageUrl: img.imageUrl,
            altText: img.altText || input.name,
            displayOrder: index,
          })),
        },
      },
    });

    for (const variant of input.variants) {
      const sku = variant.sku || `${input.sku}-${variant.size}-${variant.color}`
        .toUpperCase()
        .replace(/[^A-Z0-9-]/g, "-");
      await ensureUniqueSku(sku);
      const createdVariant = await tx.productVariant.create({
        data: {
          productId: created.id,
          size: variant.size,
          color: variant.color,
          colorHex: variant.colorHex || "#111827",
          sku,
          priceAdjustment: new Prisma.Decimal(variant.priceAdjustment),
          isActive: variant.isActive,
        },
      });
      await tx.inventory.create({
        data: { variantId: createdVariant.id, quantity: variant.stock },
      });
      if (variant.stock > 0) {
        await tx.inventoryMovement.create({
          data: {
            variantId: createdVariant.id,
            changeAmount: variant.stock,
            reason: "RESTOCK",
            note: "Initial stock",
          },
        });
      }
    }

    return created;
  });

  return getAdminProduct(product.id);
}

export async function updateProduct(id: string, input: UpdateInput) {
  const existing = await prisma.product.findUnique({ where: { id }, include: { variants: true } });
  if (!existing) throw ApiError.notFound("Bicycle not found");

  if (input.categoryId) {
    const category = await prisma.category.findUnique({ where: { id: input.categoryId } });
    if (!category) throw ApiError.badRequest("Selected category does not exist");
  }
  if (input.sku && input.sku !== existing.sku) {
    const clash = await prisma.product.findUnique({ where: { sku: input.sku } });
    if (clash) throw ApiError.conflict(`SKU "${input.sku}" is already in use`);
  }

  let slug = existing.slug;
  if (input.slug && input.slug !== existing.slug) {
    slug = await uniqueSlug(input.slug, async (candidate) =>
      Boolean(await prisma.product.findFirst({ where: { slug: candidate, id: { not: id } } })),
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.product.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.slug !== undefined ? { slug } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.shortDescription !== undefined ? { shortDescription: input.shortDescription } : {}),
        ...(input.brand !== undefined ? { brand: input.brand } : {}),
        ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
        ...(input.price !== undefined ? { price: new Prisma.Decimal(input.price) } : {}),
        ...(input.compareAtPrice !== undefined
          ? {
              compareAtPrice: input.compareAtPrice
                ? new Prisma.Decimal(input.compareAtPrice)
                : null,
            }
          : {}),
        ...(input.sku !== undefined ? { sku: input.sku } : {}),
        ...(input.material !== undefined ? { material: input.material } : {}),
        ...(input.wheelSize !== undefined ? { wheelSize: input.wheelSize } : {}),
        ...(input.gearCount !== undefined ? { gearCount: input.gearCount } : {}),
        ...(input.brakeType !== undefined ? { brakeType: input.brakeType } : {}),
        ...(input.suspensionType !== undefined ? { suspensionType: input.suspensionType } : {}),
        ...(input.weight !== undefined
          ? { weight: input.weight ? new Prisma.Decimal(input.weight) : null }
          : {}),
        ...(input.hsnCode !== undefined ? { hsnCode: input.hsnCode } : {}),
        ...(input.gstRate !== undefined ? { gstRate: new Prisma.Decimal(input.gstRate) } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(input.isFeatured !== undefined ? { isFeatured: input.isFeatured } : {}),
        ...(input.isNewArrival !== undefined ? { isNewArrival: input.isNewArrival } : {}),
        ...(input.isBestseller !== undefined ? { isBestseller: input.isBestseller } : {}),
        ...(input.tags !== undefined ? { tags: input.tags } : {}),
      },
    });

    if (input.images) {
      await tx.productImage.deleteMany({ where: { productId: id } });
      if (input.images.length) {
        await tx.productImage.createMany({
          data: input.images.map((img, index) => ({
            productId: id,
            imageUrl: img.imageUrl,
            altText: img.altText || input.name || existing.name,
            displayOrder: index,
          })),
        });
      }
    }

    if (input.variants) {
      const keptIds: string[] = [];
      for (const variant of input.variants) {
        if (variant.id) {
          const current = existing.variants.find((v) => v.id === variant.id);
          if (!current) throw ApiError.badRequest(`Variant ${variant.id} does not belong to this product`);
          await ensureUniqueSku(
            variant.sku || current.sku,
            variant.id,
          );
          await tx.productVariant.update({
            where: { id: variant.id },
            data: {
              size: variant.size,
              color: variant.color,
              colorHex: variant.colorHex || "#111827",
              sku: variant.sku || current.sku,
              priceAdjustment: new Prisma.Decimal(variant.priceAdjustment),
              isActive: variant.isActive,
            },
          });
          const inventory = await tx.inventory.findUnique({ where: { variantId: variant.id } });
          if (inventory) {
            const delta = variant.stock - inventory.quantity;
            if (delta !== 0) {
              await tx.inventory.update({
                where: { variantId: variant.id },
                data: { quantity: variant.stock },
              });
              await tx.inventoryMovement.create({
                data: {
                  variantId: variant.id,
                  changeAmount: delta,
                  reason: "ADJUSTMENT",
                  note: "Admin product edit",
                },
              });
            }
          } else {
            await tx.inventory.create({
              data: { variantId: variant.id, quantity: variant.stock },
            });
          }
          keptIds.push(variant.id);
        } else {
          const sku = variant.sku || `${existing.sku}-${variant.size}-${variant.color}`
            .toUpperCase()
            .replace(/[^A-Z0-9-]/g, "-");
          await ensureUniqueSku(sku);
          const createdVariant = await tx.productVariant.create({
            data: {
              productId: id,
              size: variant.size,
              color: variant.color,
              colorHex: variant.colorHex || "#111827",
              sku,
              priceAdjustment: new Prisma.Decimal(variant.priceAdjustment),
              isActive: variant.isActive,
            },
          });
          await tx.inventory.create({
            data: { variantId: createdVariant.id, quantity: variant.stock },
          });
          keptIds.push(createdVariant.id);
        }
      }

      const removed = existing.variants.filter((v) => !keptIds.includes(v.id));
      for (const variant of removed) {
        const hasOrders = await tx.orderItem.count({ where: { variantId: variant.id } });
        if (hasOrders > 0) {
          await tx.productVariant.update({
            where: { id: variant.id },
            data: { isActive: false },
          });
        } else {
          await tx.productVariant.delete({ where: { id: variant.id } });
        }
      }
    }
  });

  return getAdminProduct(id);
}

export async function getAdminProduct(id: string) {
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      ...productInclude,
      variants: { include: { inventory: true }, orderBy: [{ size: "asc" }, { color: "asc" }] },
    },
  });
  if (!product) throw ApiError.notFound("Bicycle not found");
  return serializeProduct(product as never, { detail: true });
}

export async function listAdminProducts(query: Record<string, unknown>) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const search = typeof query.search === "string" ? query.search : undefined;
  const category = typeof query.category === "string" ? query.category : undefined;
  const status = query.status as "active" | "inactive" | undefined;

  const where: Prisma.ProductWhereInput = {};
  if (status === "active") where.isActive = true;
  if (status === "inactive") where.isActive = false;
  if (category) where.category = { slug: category };
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { sku: { contains: search, mode: "insensitive" } },
      { brand: { contains: search, mode: "insensitive" } },
    ];
  }

  const [items, total] = await prisma.$transaction([
    prisma.product.findMany({
      where,
      include: productInclude,
      orderBy: buildProductOrderBy(query.sort as string),
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.product.count({ where }),
  ]);

  return {
    items: items.map((p) => serializeProduct(p)),
    meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function deleteProduct(id: string) {
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) throw ApiError.notFound("Bicycle not found");

  const orderItemCount = await prisma.orderItem.count({ where: { productId: id } });
  if (orderItemCount > 0) {
    await prisma.product.update({ where: { id }, data: { isActive: false } });
    return { deleted: false, archived: true };
  }
  await prisma.product.delete({ where: { id } });
  return { deleted: true, archived: false };
}

export async function facets(categorySlug?: string) {
  return facetsRepository(categorySlug);
}
