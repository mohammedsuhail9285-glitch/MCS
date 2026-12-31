import type { Metadata } from "next";
import Link from "next/link";
import { serverFetch } from "@/lib/server";
import { STORE_CONFIG } from "@/config/store";
import type { Product } from "@/types";
import { Hero } from "@/components/home/Hero";
import { ProductRail } from "@/components/home/ProductRail";
import { CategoryShowcase, type ShowcaseCard } from "@/components/home/CategoryShowcase";
import { ProudlyIndian, TopBrands } from "@/components/home/BrandSections";

export const metadata: Metadata = {
  title: {
    absolute: `${STORE_CONFIG.storeName} — Bicycles, Spares & Workshop in ${STORE_CONFIG.city}`,
  },
  description: `Shop bicycles, spares, apparel and accessories at ${STORE_CONFIG.storeName}, ${STORE_CONFIG.city} (since ${STORE_CONFIG.establishedYear}). Free ready-to-ride pickup in Pollachi and pan-India shipping.`,
  alternates: { canonical: "/" },
};

export const revalidate = 60;

const bikeCards: ShowcaseCard[] = [
  { label: "Road Bikes", href: "/products?category=road-bikes", image: "/images/categories/road.jpg" },
  { label: "Mountain Bikes", href: "/products?category=mountain-bikes", image: "/images/categories/mountain.jpg" },
  { label: "Hybrid Bikes", href: "/products?category=hybrid-bikes", image: "/images/categories/hybrid.jpg" },
  { label: "City Bikes", href: "/products?category=city-bikes", image: "/images/categories/city.jpg" },
  { label: "Kids Bikes", href: "/products?category=kids-bikes", image: "/images/categories/kids.jpg" },
  { label: "Electric Bikes", href: "/products?category=electric-bikes", image: "/images/categories/electric.jpg" },
];

const apparelCards: ShowcaseCard[] = [
  { label: "Cycling Clothing", href: "/products?q=jersey", image: "/images/home/cat-apparel.jpg" },
  { label: "Helmets", href: "/products?q=helmet", image: "/images/home/cat-helmets.jpg" },
  { label: "Cycling Shoes", href: "/products?q=shoes", image: "/images/home/cat-shoes.jpg" },
  { label: "Eyewear", href: "/products?q=sunglasses", image: "/images/home/cat-eyewear.jpg" },
];

const componentCards: ShowcaseCard[] = [
  { label: "Wheels", href: "/products?q=wheelset", image: "/images/home/cat-wheels.jpg" },
  { label: "Drivetrain", href: "/products?q=derailleur", image: "/images/home/cat-drivetrain.jpg" },
  { label: "Pedals", href: "/products?q=pedal", image: "/images/home/cat-pedals.jpg" },
  { label: "Tires", href: "/products?q=tyre", image: "/images/home/cat-tires.jpg" },
];

const accessoryCards: ShowcaseCard[] = [
  { label: "Lights", href: "/products?q=light", image: "/images/home/cat-lights.jpg" },
  { label: "Hydration", href: "/products?q=bottle", image: "/images/home/cat-hydration.jpg" },
  { label: "Bike Care", href: "/products?q=care", image: "/images/home/cat-care.jpg" },
  { label: "Pumps", href: "/products?q=pump", image: "/images/home/cat-pumps.jpg" },
];

const trainingCards: ShowcaseCard[] = [
  { label: "Indoor Trainers", href: "/products?q=trainer", image: "/images/home/cat-trainers.jpg" },
  { label: "CycloComputers", href: "/products?q=computer", image: "/images/home/cat-computers.jpg" },
  { label: "Nutrition", href: "/products?q=nutrition", image: "/images/home/cat-nutrition.webp" },
  { label: "Skin Care", href: "/products?q=sunscreen", image: "/images/home/cat-skincare.jpg" },
];

export default async function HomePage() {
  const [bestsellers, newArrivals] = await Promise.all([
    serverFetch<Product[]>("/products?bestseller=true&limit=8&sort=popular"),
    serverFetch<Product[]>("/products?newArrival=true&limit=8&sort=newest"),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Store",
    name: STORE_CONFIG.storeName,
    description: `${STORE_CONFIG.tagline} Serving riders in ${STORE_CONFIG.city} and across India since ${STORE_CONFIG.establishedYear}.`,
    url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
    logo: `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/logo/logo.svg`,
    image: `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/images/banners/og-cover.jpg`,
    telephone: STORE_CONFIG.phone,
    priceRange: "₹₹",
    address: {
      "@type": "PostalAddress",
      streetAddress: STORE_CONFIG.addressLine,
      addressLocality: STORE_CONFIG.city,
      addressRegion: STORE_CONFIG.state,
      postalCode: STORE_CONFIG.pincode,
      addressCountry: "IN",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Hero />
      <ProductRail
        title="Best Sellers"
        description="The gear Indian cyclists keep coming back to."
        href="/products?bestseller=true"
        products={bestsellers ?? []}
      />
      <CategoryShowcase
        title="Bicycles"
        columns={6}
        cards={bikeCards}
        description={
          <>
            Find your perfect ride — fast{" "}
            <Link href="/products?category=road-bikes" className="font-semibold text-ink underline-offset-2 hover:underline">
              road bikes
            </Link>
            , capable{" "}
            <Link href="/products?q=gravel" className="font-semibold text-ink underline-offset-2 hover:underline">
              gravel bikes
            </Link>
            , trail-ready{" "}
            <Link href="/products?category=mountain-bikes" className="font-semibold text-ink underline-offset-2 hover:underline">
              mountain bikes
            </Link>
            , versatile{" "}
            <Link href="/products?category=hybrid-bikes" className="font-semibold text-ink underline-offset-2 hover:underline">
              hybrid bikes
            </Link>
            , easy{" "}
            <Link href="/products?category=city-bikes" className="font-semibold text-ink underline-offset-2 hover:underline">
              city commuters
            </Link>{" "}
            and{" "}
            <Link href="/products?category=electric-bikes" className="font-semibold text-ink underline-offset-2 hover:underline">
              electric assist
            </Link>
            . Every bicycle ships workshop-checked and ready to ride.
          </>
        }
      />
      <ProductRail
        title="New Arrivals"
        description="Fresh drops from the workshop floor."
        href="/products?newArrival=true"
        products={newArrivals ?? []}
      />
      <CategoryShowcase
        title="Cycling Apparel"
        cards={apparelCards}
        description={
          <>
            Kit up with performance{" "}
            <Link href="/products?q=jersey" className="font-semibold text-ink underline-offset-2 hover:underline">
              clothing
            </Link>
            , well-ventilated{" "}
            <Link href="/products?q=helmet" className="font-semibold text-ink underline-offset-2 hover:underline">
              helmets
            </Link>
            , stiff-soled{" "}
            <Link href="/products?q=shoes" className="font-semibold text-ink underline-offset-2 hover:underline">
              cycling shoes
            </Link>{" "}
            and protective{" "}
            <Link href="/products?q=sunglasses" className="font-semibold text-ink underline-offset-2 hover:underline">
              eyewear
            </Link>{" "}
            — comfort and safety for every mile you ride.
          </>
        }
      />
      <CategoryShowcase
        title="Bicycle Components"
        cards={componentCards}
        description={
          <>
            Upgrade with crisp-shifting{" "}
            <Link href="/products?q=derailleur" className="font-semibold text-ink underline-offset-2 hover:underline">
              drivetrains
            </Link>
            , lightweight{" "}
            <Link href="/products?q=wheelset" className="font-semibold text-ink underline-offset-2 hover:underline">
              wheels
            </Link>
            , grippy{" "}
            <Link href="/products?q=pedal" className="font-semibold text-ink underline-offset-2 hover:underline">
              pedals
            </Link>{" "}
            and fast-rolling{" "}
            <Link href="/products?q=tyre" className="font-semibold text-ink underline-offset-2 hover:underline">
              tyres
            </Link>{" "}
            built to last season after season.
          </>
        }
      />
      <CategoryShowcase
        title="Bicycle Accessories"
        cards={accessoryCards}
        description={
          <>
            See and be seen with powerful{" "}
            <Link href="/products?q=light" className="font-semibold text-ink underline-offset-2 hover:underline">
              lights
            </Link>
            , carry{" "}
            <Link href="/products?q=bottle" className="font-semibold text-ink underline-offset-2 hover:underline">
              hydration
            </Link>{" "}
            on every ride, keep your bike running smoothly with{" "}
            <Link href="/products?q=care" className="font-semibold text-ink underline-offset-2 hover:underline">
              care products
            </Link>{" "}
            and never get stranded thanks to reliable{" "}
            <Link href="/products?q=pump" className="font-semibold text-ink underline-offset-2 hover:underline">
              pumps
            </Link>
            .
          </>
        }
      />
      <CategoryShowcase
        title="Training"
        cards={trainingCards}
        description={
          <>
            Get faster with indoor{" "}
            <Link href="/products?q=trainer" className="font-semibold text-ink underline-offset-2 hover:underline">
              trainers
            </Link>
            , track every ride on{" "}
            <Link href="/products?q=computer" className="font-semibold text-ink underline-offset-2 hover:underline">
              cyclocomputers
            </Link>
            , fuel properly with sports{" "}
            <Link href="/products?q=nutrition" className="font-semibold text-ink underline-offset-2 hover:underline">
              nutrition
            </Link>{" "}
            and recover well with{" "}
            <Link href="/products?q=sunscreen" className="font-semibold text-ink underline-offset-2 hover:underline">
              skin care
            </Link>{" "}
            made for long days in the saddle.
          </>
        }
      />
      <ProudlyIndian />
      <TopBrands />
    </>
  );
}
