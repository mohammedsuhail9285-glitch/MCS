import { prisma } from "../../config/prisma";
import { ApiError } from "../../middleware/errorHandler";
import { uniqueSlug } from "../../utils/slug";
import { serializeProduct } from "../products/product.serializer";
import { productInclude } from "../../repositories/product.repository";
import { z } from "zod";
import type {
  categoryCreateSchema,
  categoryUpdateSchema,
} from "../../validators/category.validators";

type CreateInput = z.infer<typeof categoryCreateSchema>;
type UpdateInput = z.infer<typeof categoryUpdateSchema>;

export async function listCategories(options: { includeInactive?: boolean } = {}) {
  const categories = await prisma.category.findMany({
    where: options.includeInactive ? {} : { isActive: true },
    include: {
      _count: {
        select: { products: { where: { isActive: true } } },
      },
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  return categories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    image: c.image,
    isActive: c.isActive,
    sortOrder: c.sortOrder,
    productCount: c._count.products,
  }));
}

export async function getCategoryBySlug(slug: string) {
  const category = await prisma.category.findUnique({ where: { slug } });
  if (!category) throw ApiError.notFound("Category not found");

  const products = await prisma.product.findMany({
    where: { categoryId: category.id, isActive: true },
    include: productInclude,
    orderBy: { isBestseller: "desc" },
    take: 8,
  });

  return {
    category: {
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      image: category.image,
      isActive: category.isActive,
    },
    products: products.map((p) => serializeProduct(p)),
  };
}

export async function createCategory(input: CreateInput) {
  const existing = await prisma.category.findUnique({ where: { name: input.name } });
  if (existing) throw ApiError.conflict("A category with this name already exists");

  const slug = await uniqueSlug(input.slug || input.name, async (candidate) =>
    Boolean(await prisma.category.findUnique({ where: { slug: candidate } })),
  );

  const category = await prisma.category.create({
    data: {
      name: input.name,
      slug,
      description: input.description,
      image: input.image,
      isActive: input.isActive,
      sortOrder: input.sortOrder,
    },
  });
  return category;
}

export async function updateCategory(id: string, input: UpdateInput) {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound("Category not found");

  if (input.name && input.name !== existing.name) {
    const clash = await prisma.category.findFirst({
      where: { name: input.name, id: { not: id } },
    });
    if (clash) throw ApiError.conflict("A category with this name already exists");
  }

  let slug = existing.slug;
  if (input.slug && input.slug !== existing.slug) {
    slug = await uniqueSlug(input.slug, async (candidate) =>
      Boolean(await prisma.category.findFirst({ where: { slug: candidate, id: { not: id } } })),
    );
  }

  return prisma.category.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.slug !== undefined ? { slug } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.image !== undefined ? { image: input.image } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
    },
  });
}

export async function deleteCategory(id: string) {
  const category = await prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { products: true } } },
  });
  if (!category) throw ApiError.notFound("Category not found");
  if (category._count.products > 0) {
    throw ApiError.conflict(
      "This category still has bicycles. Move or delete them first, or deactivate the category.",
    );
  }
  await prisma.category.delete({ where: { id } });
  return true;
}
