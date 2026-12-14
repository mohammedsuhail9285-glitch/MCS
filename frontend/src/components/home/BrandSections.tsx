import Link from "next/link";
import { ArrowRight } from "lucide-react";

const indianBrands = [
  "Apace",
  "Gambitt",
  "Kittoo",
  "Unived",
  "Trekk",
  "Fast&Up",
  "Stroom",
  "Sport Canvas",
];

const topBrands = [
  "Shimano",
  "SRAM",
  "Trek",
  "Specialized",
  "Giant",
  "Merida",
  "Giro",
  "Kask",
  "Oakley",
  "Castelli",
  "Wahoo",
  "COROS",
  "Maxxis",
  "Schwalbe",
  "Continental",
  "Park Tool",
  "Muc-Off",
  "Lezyne",
  "Cateye",
  "100%",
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
            Homegrown brands building world-class cycling gear —{" "}
            <Link href="/products?brand=Apace" className="font-semibold text-ink underline-offset-2 hover:underline">
              Apace
            </Link>{" "}
            apparel,{" "}
            <Link href="/products?brand=Gambitt" className="font-semibold text-ink underline-offset-2 hover:underline">
              Gambitt
            </Link>{" "}
            kits and{" "}
            <Link href="/products?brand=Kittoo" className="font-semibold text-ink underline-offset-2 hover:underline">
              Kittoo
            </Link>{" "}
            balance bikes for future riders, plus Indian-made sports nutrition from{" "}
            <Link href="/products?brand=Unived" className="font-semibold text-ink underline-offset-2 hover:underline">
              Unived
            </Link>
            ,{" "}
            <Link href="/products?brand=Fast%26Up" className="font-semibold text-ink underline-offset-2 hover:underline">
              Fast&amp;Up
            </Link>{" "}
            and{" "}
            <Link href="/products?brand=Trekk" className="font-semibold text-ink underline-offset-2 hover:underline">
              Trekk
            </Link>
            . Made in India, ridden everywhere.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {indianBrands.map((brand) => (
            <Link
              key={brand}
              href={`/products?brand=${encodeURIComponent(brand)}`}
              className="flex h-20 items-center justify-center rounded-md border border-black/10 bg-white px-3 text-center text-sm font-black uppercase tracking-tight transition hover:border-black hover:shadow-card"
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
              The names Indian cyclists trust — components, apparel, nutrition and more.
            </p>
          </div>
          <Link
            href="/products"
            className="group flex items-center gap-1 text-sm font-bold uppercase tracking-wide transition hover:text-ruby"
          >
            View All 300+ Brands
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
          {topBrands.map((brand) => (
            <Link
              key={brand}
              href={`/products?brand=${encodeURIComponent(brand)}`}
              className="flex h-20 items-center justify-center rounded-md border border-black/10 bg-white px-2 text-center text-sm font-black uppercase tracking-tight text-ink-700 transition hover:border-black hover:text-black hover:shadow-card"
            >
              {brand}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
