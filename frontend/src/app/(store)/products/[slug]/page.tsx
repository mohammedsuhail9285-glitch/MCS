import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Truck } from "lucide-react";
import { serverFetch } from "@/lib/server";
import type { Product, Review, ReviewSummaryData } from "@/types";
import { formatINR } from "@/lib/utils";
import { ProductGallery } from "@/components/products/ProductGallery";
import { PurchasePanel } from "@/components/products/PurchasePanel";
import { ProductTabs } from "@/components/products/ProductTabs";
import { ProductRail } from "@/components/home/ProductRail";
import { MobileBuyBar } from "@/components/products/MobileBuyBar";
import { AIProductInsights } from "@/components/ai/AIProductInsights";
import { STORE_CONFIG } from "@/config/store";

interface DetailResponse {
  product: Product;
  reviews: Review[];
  reviewSummary: { summary: ReviewSummaryData["summary"] };
  related: Product[];
}

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const data = await serverFetch<DetailResponse>(`/products/${params.slug}`, 300);
  if (!data?.product) return { title: "Bicycle not found" };
  const product = data.product;
  return {
    title: `${product.name} — ${product.brand}`,
    description:
      product.shortDescription ||
      `Buy the ${product.name} at ${STORE_CONFIG.storeName}, ${STORE_CONFIG.city}. ${product.category?.name ?? ""} bicycle, workshop assembled with free pickup in Pollachi and pan-India shipping.`,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      title: product.name,
      description: product.shortDescription ?? undefined,
      images: product.images[0] ? [{ url: product.images[0].url }] : undefined,
    },
  };
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const data = await serverFetch<DetailResponse>(`/products/${params.slug}`, 60);
  if (!data?.product) notFound();

  const { product, related, reviews, reviewSummary } = data;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: product.images.map((image) => `${siteUrl}${image.url}`),
    description: product.shortDescription || product.description,
    sku: product.sku,
    brand: { "@type": "Brand", name: product.brand },
    category: product.category?.name,
    ...(product.reviewCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.rating,
            reviewCount: product.reviewCount,
          },
        }
      : {}),
    offers: {
      "@type": "Offer",
      url: `${siteUrl}/products/${product.slug}`,
      priceCurrency: "INR",
      price: product.priceFrom,
      availability: product.inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "Bicycles", item: `${siteUrl}/products` },
      {
        "@type": "ListItem",
        position: 3,
        name: product.name,
        item: `${siteUrl}/products/${product.slug}`,
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />

      <div className="container-x py-6 lg:py-10">
        <nav className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-400" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-ink">
            Home
          </Link>
          <ChevronRight className="h-3 w-3" />
          <Link href="/products" className="hover:text-ink">
            Bicycles
          </Link>
          <ChevronRight className="h-3 w-3" />
          {product.category ? (
            <>
              <Link href={`/products?category=${product.category.slug}`} className="hover:text-ink">
                {product.category.name}
              </Link>
              <ChevronRight className="h-3 w-3" />
            </>
          ) : null}
          <span className="text-ink-600">{product.name}</span>
        </nav>

        <div className="mt-5 grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <ProductGallery images={product.images} name={product.name} />
            <div className="mt-4 hidden items-center justify-between rounded-2xl border border-ink/10 bg-white/60 px-4 py-3 text-[11px] text-ink-500 lg:flex">
              <span className="flex items-center gap-1.5">
                <Truck className="h-4 w-4 text-ink-600" /> Free shipping over ₹1,499
              </span>
              <span>30-day returns</span>
              <span>Secure Razorpay checkout</span>
            </div>
          </div>
          <PurchasePanel product={product} />
        </div>

        <AIProductInsights slug={product.slug} productName={product.name} />

        <ProductTabs
          product={product}
          initialReviews={{ summary: reviewSummary.summary, reviews }}
        />
      </div>

      {related.length ? (
        <div className="border-t border-ink/10">
          <ProductRail
            eyebrow="You might also like"
            title="More bicycles from this collection."
            href={`/products?category=${product.category?.slug ?? ""}`}
            products={related}
          />
        </div>
      ) : null}

      <MobileBuyBar productName={product.name} price={product.priceFrom} />
    </>
  );
}
