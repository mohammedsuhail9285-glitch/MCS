import type { Metadata } from "next";
import { serverFetch } from "@/lib/server";
import type { Category, Product } from "@/types";
import { Hero } from "@/components/home/Hero";
import { CategoryGrid } from "@/components/home/CategoryGrid";
import { ProductRail } from "@/components/home/ProductRail";
import {
  BrandMarquee,
  CommunitySection,
  PromoSplit,
  Testimonials,
} from "@/components/home/MarketingSections";
import { EditorialSection, ValueProps } from "@/components/home/StorySections";

export const metadata: Metadata = {
  title: "Cadence Cycles — Bicycles for every kind of ride",
  description:
    "Shop mountain, road, hybrid, city, kids' and electric bicycles at Cadence Cycles. Workshop-assembled, free shipping over ₹4,999 and 30-day returns.",
  alternates: { canonical: "/" },
};

export const revalidate = 60;

export default async function HomePage() {
  const [categories, bestsellers, newArrivals, featured] = await Promise.all([
    serverFetch<Category[]>("/categories"),
    serverFetch<Product[]>("/products?bestseller=true&limit=8&sort=popular"),
    serverFetch<Product[]>("/products?newArrival=true&limit=8&sort=newest"),
    serverFetch<Product[]>("/products?featured=true&limit=8&sort=popular"),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Store",
    name: "Cadence Cycles",
    description: "Independent bicycle shop for mountain, road, hybrid, city, kids' and electric bicycles.",
    url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
    logo: `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/logo/logo.svg`,
    image: `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/images/banners/og-cover.jpg`,
    priceRange: "₹₹",
    address: {
      "@type": "PostalAddress",
      addressCountry: "IN",
      addressLocality: "Pune",
      addressRegion: "Maharashtra",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Hero />
      <BrandMarquee />
      <CategoryGrid categories={categories ?? []} />
      <ProductRail
        eyebrow="Rider favourites"
        title="The bicycles everyone is talking about."
        description="Proven platforms, real-world tested and ready to ride."
        href="/products?bestseller=true"
        products={bestsellers ?? []}
      />
      <PromoSplit />
      <ProductRail
        eyebrow="Just landed"
        title="New season arrivals."
        description="Fresh geometry, fresh colourways — the latest into the workshop."
        href="/products?newArrival=true"
        products={newArrivals ?? []}
      />
      <ValueProps />
      <EditorialSection />
      <ProductRail
        eyebrow="Curated by Cadence"
        title="Featured builds we would ride ourselves."
        href="/products"
        products={featured ?? []}
      />
      <Testimonials />
      <CommunitySection />
    </>
  );
}
