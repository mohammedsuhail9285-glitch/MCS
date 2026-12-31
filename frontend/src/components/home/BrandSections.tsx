import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { STORE_CONFIG } from "@/config/store";

const indianBrands = [
  ...STORE_CONFIG.proudlyIndianBrands,
  "Apace",
  "Unived",
  "Fast&Up",
  "Kittoo",
];

const topBrands = [
  "Hero Cycles",
  "Hercules",
  "Montra",
  "Firefox",
  "Phoenix",
  "Shimano",
  "Giant",
  "Trek",
  "Giro",
  "Kryptonite",
  "SRAM",
  "Maxxis",
  "Schwalbe",
  "Continental",
  "Park Tool",
  "Muc-Off",
  "Lezyne",
  "Cateye",
];

export function ProudlyIndian() {
  return (
    <section className="border-t border-black/10 py-10 md:py-14">
      <div className="container-x">
        <div className="max-w-3xl">
          <h2 className="text-2xl font-black uppercase tracking-tight md:text-3xl">
            Proudly Indian
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-500">
            Trusted Indian bicycle &amp; cycling brands stocked at {STORE_CONFIG.storeName} —{" "}
            {STORE_CONFIG.proudlyIndianBrands.map((brand, idx) => (
              <span key={brand}>
                <Link
                  href={`/products?brand=${encodeURIComponent(brand)}`}
                  className="font-semibold text-ink underline-offset-2 hover:underline"
                >
                  {brand}
                </Link>
                {idx < STORE_CONFIG.proudlyIndianBrands.length - 1 ? ", " : ""}
              </span>
            ))}
            , plus Indian cycling apparel and nutrition built for local roads and ghat climbs.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {indianBrands.map((brand) => (
            <Link
              key={brand}
              href={`/products?brand=${encodeURIComponent(brand)}`}
              className="flex h-20 items-center justify-center rounded-md border border-black/15 bg-white px-3 text-center text-[15px] font-black uppercase tracking-wide text-ink transition hover:border-black hover:shadow-card"
            >
              {brand}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export function TopBrands() {
  return (
    <section className="border-t border-black/10 py-10 md:py-14">
      <div className="container-x">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div>
            <h2 className="text-2xl font-black uppercase tracking-tight md:text-3xl">
              Our Top Brands
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Authorized bicycles, spares and accessories — including Hero Cycles, Hercules, Montra,
              Firefox, Phoenix, Shimano and more.
            </p>
          </div>
          <Link
            href="/products"
            className="group flex items-center gap-1 text-sm font-bold uppercase tracking-wide transition hover:text-ruby"
          >
            View All Brands
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {topBrands.map((brand) => (
            <Link
              key={brand}
              href={`/products?brand=${encodeURIComponent(brand)}`}
              className="flex h-20 items-center justify-center rounded-md border border-black/15 bg-white px-2 text-center text-[15px] font-black uppercase tracking-wide text-ink transition hover:border-black hover:text-ruby hover:shadow-card"
            >
              {brand}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
