import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { serverFetch } from "@/lib/server";
import type { Category } from "@/types";

export const metadata: Metadata = {
  title: "Bicycle categories",
  description:
    "Explore Maharaja Cycle Stores by terrain: mountain, road, hybrid, city, kids' and electric bicycles.",
  alternates: { canonical: "/categories" },
};

export const revalidate = 120;

export default async function CategoriesPage() {
  const categories = (await serverFetch<Category[]>("/categories")) ?? [];

  return (
    <div className="container-x py-10 lg:py-16">
      <div className="max-w-2xl">
        <p className="eyebrow">Find your terrain</p>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
          Six ways to ride.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-500">
          Every category is curated by our team, not a marketplace algorithm. Start with how you
          want to ride and we will narrow it down together.
        </p>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((category) => (
          <Link
            key={category.id}
            href={`/categories/${category.slug}`}
            className="group overflow-hidden rounded-3xl border border-ink/10 bg-white transition hover:shadow-card"
          >
            <div className="relative aspect-[4/3] overflow-hidden bg-paper">
              {category.image ? (
                <Image
                  src={category.image}
                  alt={category.name}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition duration-500 group-hover:scale-[1.03]"
                />
              ) : null}
            </div>
            <div className="flex items-start justify-between gap-3 p-5">
              <div>
                <h2 className="font-display text-xl font-semibold tracking-tight">{category.name}</h2>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-500">
                  {category.description}
                </p>
                <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-400">
                  {category.productCount ?? 0} bicycles
                </p>
              </div>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ink/15 transition group-hover:bg-ink group-hover:text-paper">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
