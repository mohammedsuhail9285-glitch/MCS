import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ChevronRight } from "lucide-react";
import { serverFetch } from "@/lib/server";
import type { Category } from "@/types";
import { ProductsBrowser } from "@/components/products/ProductsBrowser";
import { ProductCardSkeleton } from "@/components/ui/States";

export const revalidate = 120;

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const data = await serverFetch<{ category: Category }>(`/categories/${params.slug}`, 300);
  const category = data?.category;
  if (!category) return { title: "Category" };
  return {
    title: `${category.name}`,
    description: category.description || `Shop ${category.name} at Maharaja Cycle Stores.`,
    alternates: { canonical: `/categories/${category.slug}` },
  };
}

export default async function CategoryPage({ params }: { params: { slug: string } }) {
  const data = await serverFetch<{ category: Category }>(`/categories/${params.slug}`, 120);
  const category = data?.category;

  if (!category) {
    return (
      <div className="container-x py-24 text-center">
        <h1 className="font-display text-3xl font-semibold">Category not found</h1>
        <p className="mt-2 text-sm text-ink-500">This collection may have been renamed or removed.</p>
        <Link href="/categories" className="btn-primary mt-6">
          Browse all categories
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="relative overflow-hidden bg-ink text-paper">
        <Image
          src={category.image || "/images/banners/hero.jpg"}
          alt={category.name}
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/70 to-ink/20" />
        <div className="container-x relative py-16 lg:py-24">
          <nav className="flex items-center gap-1.5 text-[11px] text-paper/50" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-paper">
              Home
            </Link>
            <ChevronRight className="h-3 w-3" />
            <Link href="/categories" className="hover:text-paper">
              Categories
            </Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-paper/80">{category.name}</span>
          </nav>
          <h1 className="mt-4 max-w-2xl font-display text-4xl font-semibold tracking-tight sm:text-5xl">
            {category.name}
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-paper/65">{category.description}</p>
        </div>
      </div>

      <Suspense
        fallback={
          <div className="container-x grid grid-cols-2 gap-6 py-12 sm:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <ProductCardSkeleton key={index} />
            ))}
          </div>
        }
      >
        <ProductsBrowser
          lockedCategory={category.slug}
          categoryName={category.name}
          heading={category.name}
          subheading={category.description ?? undefined}
        />
      </Suspense>
    </div>
  );
}
