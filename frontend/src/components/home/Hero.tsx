import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Star } from "lucide-react";

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-ink text-paper">
      <Image
        src="/images/banners/hero.jpg"
        alt="Mountain biker riding a ridge trail at sunset"
        fill
        priority
        sizes="100vw"
        className="object-cover object-[62%_center] opacity-80"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/60 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-ink/20" />

      <div className="container-x relative flex min-h-[560px] flex-col justify-end pb-12 pt-24 sm:min-h-[620px] lg:min-h-[680px] lg:justify-center lg:pb-24">
        <div className="max-w-2xl">
          <div className="flex items-center gap-3">
            <span className="h-px w-8 bg-lime" />
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-lime">
              New season · 2026 collection
            </p>
          </div>
          <h1 className="mt-5 font-display text-[clamp(2.9rem,7vw,5.4rem)] font-semibold uppercase leading-[0.93] tracking-[-0.04em]">
            Find the ride
            <span className="mt-2 block text-[0.52em] font-normal normal-case italic tracking-tight text-paper/85">
              that moves the way you do.
            </span>
          </h1>
          <p className="mt-6 max-w-md text-[15px] leading-relaxed text-paper/70">
            Mountain, road, city, kids and electric bicycles — chosen by riders, assembled by our
            workshop, and ready for wherever the day takes you.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/products" className="btn-lime h-12 px-7 text-[15px]">
              Shop all bicycles <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/products?category=electric-bikes"
              className="btn h-12 rounded-full border border-white/25 bg-white/5 px-7 text-[15px] text-paper backdrop-blur transition hover:border-white hover:bg-white/10"
            >
              Explore electric
            </Link>
          </div>
          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-paper/60">
            <span className="flex items-center gap-1.5">
              <Star className="h-3.5 w-3.5 fill-lime text-lime" />
              4.8 average sample rating
            </span>
            <span className="hidden h-3 w-px bg-paper/20 sm:block" />
            <span>Free shipping over ₹4,999</span>
            <span className="hidden h-3 w-px bg-paper/20 sm:block" />
            <span>30-day returns</span>
          </div>
        </div>
      </div>

      <div className="relative border-t border-white/10 bg-ink/60 backdrop-blur">
        <div className="container-x grid grid-cols-2 gap-4 py-4 text-center text-[11px] font-medium uppercase tracking-[0.18em] text-paper/60 sm:grid-cols-4">
          {["Workshop assembled", "Rider-owned support", "Secure checkout", "Pan-India delivery"].map(
            (item) => (
              <span key={item} className="truncate">
                {item}
              </span>
            ),
          )}
        </div>
      </div>
    </section>
  );
}
