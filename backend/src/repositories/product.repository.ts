import { Prisma } from "@prisma/client";
import { prisma } from "../config/prisma";
import {
  buildProductOrderBy,
  buildProductWhere,
  ProductFilters,
} from "../modules/products/product.serializer";

export const productInclude = {
  category: true,
  images: { orderBy: { displayOrder: "asc" as const } },
  variants: { include: { inventory: true }, orderBy: { size: "asc" as const } },
  _count: { select: { reviews: { where: { isApproved: true } } } },
} satisfies Prisma.ProductInclude;

export async function findMany(filters: ProductFilters, page: number, limit: number, sort?: string) {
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
  return { items, total };
}

export async function findById(id: string) {
  return prisma.product.findUnique({ where: { id }, include: productInclude });
}

export async function findBySlug(slug: string) {
  return prisma.product.findUnique({ where: { slug }, include: productInclude });
}

export async function ratingsFor(productIds: string[]) {
  if (!productIds.length) return new Map<string, { average: number; count: number }>();
  const groups = await prisma.review.groupBy({
    by: ["productId"],
    where: { productId: { in: productIds }, isApproved: true },
    _avg: { rating: true },
    _count: { rating: true },
  });
  const map = new Map<string, { average: number; count: number }>();
  for (const group of groups) {
    map.set(group.productId, {
      average: Math.round((group._avg.rating ?? 0) * 10) / 10,
      count: group._count.rating,
    });
  }
  return map;
}

export async function facets(categorySlug?: string) {
  const where = buildProductWhere({ category: categorySlug });
  const products = await prisma.product.findMany({
    where,
    select: {
      brand: true,
      material: true,
      wheelSize: true,
      brakeType: true,
      suspensionType: true,
      gearCount: true,
      price: true,
    },
  });

  const unique = (values: (string | null)[]) =>
    Array.from(new Set(values.filter((v): v is string => Boolean(v)))).sort();

  const prices = products.map((p) => Number(p.price));
  return {
    brands: unique(products.map((p) => p.brand)),
    materials: unique(products.map((p) => p.material)),
    wheelSizes: unique(products.map((p) => p.wheelSize)),
    brakeTypes: unique(products.map((p) => p.brakeType)),
    suspensionTypes: unique(products.map((p) => p.suspensionType)),
    gearCounts: Array.from(new Set(products.map((p) => p.gearCount).filter((v): v is number => v !== null))).sort(
      (a, b) => a - b,
    ),
    priceRange: {
      min: prices.length ? Math.min(...prices) : 0,
      max: prices.length ? Math.max(...prices) : 0,
    },
  };
}
