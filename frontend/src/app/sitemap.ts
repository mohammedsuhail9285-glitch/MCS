import type { MetadataRoute } from "next";
import { serverFetch } from "@/lib/server";
import type { Category, Product } from "@/types";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const [products, categories] = await Promise.all([
    serverFetch<Product[]>("/products?limit=60", 3600),
    serverFetch<Category[]>("/categories", 3600),
  ]);

  const staticRoutes = [
    "",
    "/products",
    "/categories",
    "/compare",
    "/ride-dna",
    "/bike-fit",
    "/services",
    "/search",
    "/about",
    "/contact",
    "/faq",
    "/policies",
    "/policies/privacy",
    "/policies/terms",
    "/policies/shipping",
    "/policies/returns",
    "/policies/warranty",
  ].map((path) => ({
    url: `${base}${path}`,
    lastModified: new Date(),
    changeFrequency: (path === "" ? "daily" : "weekly") as "daily" | "weekly",
    priority: path === "" ? 1 : 0.6,
  }));

  return [
    ...staticRoutes,
    ...(categories ?? []).map((category) => ({
      url: `${base}/categories/${category.slug}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...(products ?? []).map((product) => ({
      url: `${base}/products/${product.slug}`,
      lastModified: new Date(product.createdAt),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
