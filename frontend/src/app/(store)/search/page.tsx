import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ProductsBrowser } from "@/components/products/ProductsBrowser";
import { ProductCardSkeleton } from "@/components/ui/States";

export const metadata: Metadata = {
  title: "Search bicycles",
  description: "Search Maharaja Cycle Stores by name, brand, category or specification.",
  robots: { index: false, follow: true },
};

export default function SearchPage({ searchParams }: { searchParams: { q?: string } }) {
  const query = (searchParams.q || "").trim();

  if (!query) {
    return (
      <div className="container-x py-24 text-center">
        <p className="eyebrow">Search</p>
        <h1 className="mt-2 font-display text-4xl font-semibold">What are you looking for?</h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-ink-500">
          Use the search button in the header, or start with one of these collections.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {[
            { label: "Mountain bikes", href: "/products?category=mountain-bikes" },
            { label: "Road bikes", href: "/products?category=road-bikes" },
            { label: "Electric bikes", href: "/products?category=electric-bikes" },
            { label: "Kids' bikes", href: "/products?category=kids-bikes" },
          ].map((item) => (
            <Link key={item.href} href={item.href} className="chip">
              {item.label}
            </Link>
          ))}
        </div>
      </div>
    );
  }

  return (
    <Suspense
      fallback={
        <div className="container-x grid grid-cols-2 gap-6 py-12 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <ProductCardSkeleton key={index} />
          ))}
        </div>
      }
    >
      <ProductsBrowser mode="search" heading={`Results for “${query}”`} />
    </Suspense>
  );
}
