import { Product, ProductImage, ProductVariant, Inventory, Category, Prisma } from "@prisma/client";
import { toNumber } from "../../utils/money";

export type ProductWithRelations = Product & {
  category?: Category | null;
  images: ProductImage[];
  variants: (ProductVariant & { inventory: Inventory | null })[];
  _count?: { reviews: number };
};

export function serializeVariant(variant: ProductVariant & { inventory: Inventory | null }, basePrice: number) {
  const stock = variant.inventory
    ? Math.max(0, variant.inventory.quantity - variant.inventory.reservedQuantity)
    : 0;
  return {
    id: variant.id,
    size: variant.size,
    color: variant.color,
    colorHex: variant.colorHex,
    sku: variant.sku,
    priceAdjustment: toNumber(variant.priceAdjustment),
    price: Math.round((basePrice + toNumber(variant.priceAdjustment)) * 100) / 100,
    stock,
    inStock: stock > 0,
    isActive: variant.isActive,
  };
}

export function serializeProduct(
  product: ProductWithRelations,
  options: { detail?: boolean; rating?: { average: number; count: number } } = {},
) {
  const basePrice = toNumber(product.price);
  const variants = (product.variants ?? []).map((v) => serializeVariant(v, basePrice));
  const activeVariants = variants.filter((v) => v.isActive);
  const totalStock = activeVariants.reduce((sum, v) => sum + v.stock, 0);
  const prices = activeVariants.length
    ? activeVariants.map((v) => v.price)
    : [basePrice];
  const priceFrom = Math.min(...prices);
  const compareAt = product.compareAtPrice ? toNumber(product.compareAtPrice) : null;
  const discountPercent = compareAt && compareAt > priceFrom
    ? Math.round(((compareAt - priceFrom) / compareAt) * 100)
    : 0;

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    shortDescription: product.shortDescription,
    ...(options.detail ? { description: product.description } : {}),
    brand: product.brand,
    category: product.category
      ? { id: product.category.id, name: product.category.name, slug: product.category.slug }
      : null,
    price: basePrice,
    priceFrom,
    compareAtPrice: compareAt,
    discountPercent,
    sku: product.sku,
    material: product.material,
    wheelSize: product.wheelSize,
    gearCount: product.gearCount,
    brakeType: product.brakeType,
    suspensionType: product.suspensionType,
    weight: product.weight ? toNumber(product.weight) : null,
    hsnCode: product.hsnCode,
    gstRate: toNumber(product.gstRate),
    isActive: product.isActive,
    isFeatured: product.isFeatured,
    isNewArrival: product.isNewArrival,
    isBestseller: product.isBestseller,
    tags: product.tags,
    images: (product.images ?? [])
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((img) => ({ id: img.id, url: img.imageUrl, altText: img.altText ?? product.name })),
    variants,
    totalStock,
    inStock: totalStock > 0,
    rating: options.rating?.average ?? 0,
    reviewCount: options.rating?.count ?? product._count?.reviews ?? 0,
    createdAt: product.createdAt,
  };
}

export type ProductFilters = {
  category?: string;
  categoryId?: string;
  brands?: string[];
  materials?: string[];
  wheelSizes?: string[];
  brakeTypes?: string[];
  suspensionTypes?: string[];
  gearCounts?: number[];
  minPrice?: number;
  maxPrice?: number;
  availability?: "in-stock" | "out-of-stock";
  search?: string;
  ids?: string[];
  featured?: boolean;
  newArrival?: boolean;
  bestseller?: boolean;
  onSale?: boolean;
  includeInactive?: boolean;
};

export function buildProductWhere(filters: ProductFilters): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = {};
  if (!filters.includeInactive) where.isActive = true;

  if (filters.categoryId) where.categoryId = filters.categoryId;
  else if (filters.category) where.category = { slug: filters.category };

  if (filters.brands?.length) where.brand = { in: filters.brands, mode: "insensitive" };
  if (filters.materials?.length) where.material = { in: filters.materials, mode: "insensitive" };
  if (filters.wheelSizes?.length) where.wheelSize = { in: filters.wheelSizes };
  if (filters.brakeTypes?.length) where.brakeType = { in: filters.brakeTypes, mode: "insensitive" };
  if (filters.suspensionTypes?.length)
    where.suspensionType = { in: filters.suspensionTypes, mode: "insensitive" };
  if (filters.gearCounts?.length) where.gearCount = { in: filters.gearCounts };

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    where.price = {
      ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
      ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}),
    };
  }

  if (filters.availability === "in-stock") {
    where.variants = {
      some: { isActive: true, inventory: { quantity: { gt: 0 } } },
    };
  } else if (filters.availability === "out-of-stock") {
    where.NOT = {
      variants: { some: { isActive: true, inventory: { quantity: { gt: 0 } } } },
    };
  }

  if (filters.ids?.length) where.id = { in: filters.ids };
  if (filters.featured) where.isFeatured = true;
  if (filters.newArrival) where.isNewArrival = true;
  if (filters.bestseller) where.isBestseller = true;
  if (filters.onSale) where.compareAtPrice = { not: null };

  if (filters.search) {
    const q = filters.search.trim();
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { brand: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { shortDescription: { contains: q, mode: "insensitive" } },
      { sku: { contains: q, mode: "insensitive" } },
      { category: { name: { contains: q, mode: "insensitive" } } },
      { tags: { has: q.toLowerCase() } },
    ];
  }

  return where;
}

export function buildProductOrderBy(sort?: string): Prisma.ProductOrderByWithRelationInput {
  switch (sort) {
    case "price-asc":
      return { price: "asc" };
    case "price-desc":
      return { price: "desc" };
    case "popular":
      return { orderItems: { _count: "desc" } };
    case "rating":
      return { reviews: { _count: "desc" } };
    case "oldest":
      return { createdAt: "asc" };
    case "newest":
    default:
      return { createdAt: "desc" };
  }
}
