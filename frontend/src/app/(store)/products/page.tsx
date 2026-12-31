import { Suspense } from "react";
import type { Metadata } from "next";
import { ProductsBrowser } from "@/components/products/ProductsBrowser";
import { ProductCardSkeleton } from "@/components/ui/States";

export const metadata: Metadata = {
  title: "Shop bicycles",
  description:
    "Browse every bicycle at Maharaja Cycle Stores — mountain, road, hybrid, city, kids' and electric. Filter by brand, price, frame material, wheel size and more.",
  alternates: { canonical: "/products" },
};

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="container-x py-12">
          <div className="mb-8 h-10 w-64 animate-pulse rounded-full bg-ink/[0.06]" />
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <ProductCardSkeleton key={index} />
            ))}
          </div>
        </div>
      }
    >
      <ProductsBrowser />
    </Suspense>
  );
}
