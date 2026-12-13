import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import type { Category } from "@/types";
import { cn } from "@/lib/utils";

export function CategoryGrid({ categories }: { categories: Category[] }) {
  if (!categories.length) return null;

  return (
    <section className="section">
      <div className="container-x">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Shop by terrain</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              A bicycle for every kind of ride.
            </h2>
          </div>
          <Link href="/products" className="group flex items-center gap-1.5 text-sm font-semibold">
            All bicycles
            <ArrowUpRight className="h-4 w-4 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {categories.map((category, index) => (
            <Link
              key={category.id}
              href={`/products?category=${category.slug}`}
              className={cn(
                "group relative overflow-hidden rounded-3xl bg-ink",
                index === 0
                  ? "col-span-2 row-span-2 aspect-[4/3] lg:aspect-auto lg:min-h-[420px]"
                  : index === 5
                    ? "col-span-2 aspect-[4/3] lg:col-span-1"
                    : "aspect-[4/3] lg:aspect-[4/3]",
              )}
            >
              {category.image ? (
                <Image
                  src={category.image}
                  alt={category.name}
                  fill
                  sizes={index === 0 ? "(max-width: 1024px) 100vw, 50vw" : "(max-width: 1024px) 50vw, 25vw"}
                  className="object-cover transition duration-700 group-hover:scale-[1.04]"
                />
              ) : null}
              <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/25 to-ink/5" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 sm:p-5">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-lime">
                    {category.productCount ?? 0} bicycles
                  </p>
                  <h3
                    className={cn(
                      "mt-1 font-display font-semibold text-paper",
                      index === 0 ? "text-2xl sm:text-3xl" : "text-lg sm:text-xl",
                    )}
                  >
                    {category.name}
                  </h3>
                  {index === 0 ? (
                    <p className="mt-2 line-clamp-2 max-w-sm text-xs text-paper/60">
                      {category.description}
                    </p>
                  ) : null}
                </div>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-paper backdrop-blur transition group-hover:bg-lime group-hover:text-ink">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
