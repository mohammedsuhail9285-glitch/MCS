"use client";

import Link from "next/link";
import { useRef } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import type { Product } from "@/types";
import { ProductCard } from "@/components/products/ProductCard";

export function ProductRail({
  eyebrow,
  title,
  description,
  href,
  products,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  href: string;
  products: Product[];
}) {
  const scroller = useRef<HTMLDivElement>(null);

  const scrollBy = (direction: 1 | -1) => {
    if (!scroller.current) return;
    const amount = scroller.current.clientWidth * 0.8;
    scroller.current.scrollBy({ left: direction * amount, behavior: "smooth" });
  };

  if (!products.length) return null;

  return (
    <section className="section border-t border-ink/10">
      <div className="container-x">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-xl">
            <p className="eyebrow">{eyebrow}</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h2>
            {description ? <p className="mt-2 text-sm text-ink-500">{description}</p> : null}
          </div>
          <div className="flex items-center gap-2">
            <Link href={href} className="group mr-2 hidden items-center gap-1.5 text-sm font-semibold sm:flex">
              View all
              <ArrowUpRight className="h-4 w-4 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
            <button
              onClick={() => scrollBy(-1)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-ink/15 transition hover:border-ink"
              aria-label="Scroll left"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => scrollBy(1)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-ink/15 transition hover:border-ink"
              aria-label="Scroll right"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div
          ref={scroller}
          className="hide-scrollbar mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 sm:gap-6"
        >
          {products.map((product) => (
            <div
              key={product.id}
              className="w-[78%] shrink-0 snap-start sm:w-[46%] lg:w-[31%] xl:w-[23.5%]"
            >
              <ProductCard product={product} />
            </div>
          ))}
        </div>
        <Link href={href} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold sm:hidden">
          View all <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}
