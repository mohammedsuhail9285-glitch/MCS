"use client";

import Link from "next/link";
import { useRef } from "react";
import { ArrowLeft, ArrowRight, ChevronRight } from "lucide-react";
import type { Product } from "@/types";
import { ProductCard } from "@/components/products/ProductCard";

export function ProductRail({
  eyebrow,
  title,
  description,
  href,
  products,
}: {
  eyebrow?: string;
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
    <section className="border-t border-black/10 py-10 md:py-12">
      <div className="container-x">
        <div className="flex items-end justify-between gap-4">
          <div>
            {eyebrow ? (
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-ruby">{eyebrow}</p>
            ) : null}
            <h2 className="mt-1 text-2xl font-black uppercase tracking-tight md:text-3xl">{title}</h2>
            {description ? <p className="mt-1 text-sm text-gray-500">{description}</p> : null}
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={href}
              className="group mr-2 hidden items-center gap-1 text-sm font-bold uppercase tracking-wide transition hover:text-ruby sm:flex"
            >
              View All
              <ChevronRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </Link>
            <button
              onClick={() => scrollBy(-1)}
              className="hidden h-9 w-9 items-center justify-center border border-black/20 transition hover:bg-black hover:text-white sm:flex"
              aria-label="Scroll left"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => scrollBy(1)}
              className="hidden h-9 w-9 items-center justify-center border border-black/20 transition hover:bg-black hover:text-white sm:flex"
              aria-label="Scroll right"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div
          ref={scroller}
          className="hide-scrollbar mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-1 md:gap-5"
        >
          {products.map((product) => (
            <div
              key={product.id}
              className="h-full w-[72%] shrink-0 snap-start sm:w-[45%] lg:w-[31%] xl:w-[23%]"
            >
              <ProductCard product={product} />
            </div>
          ))}
        </div>

        <Link
          href={href}
          className="mt-4 inline-flex items-center gap-1 text-sm font-bold uppercase tracking-wide hover:text-ruby sm:hidden"
        >
          View All <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}
