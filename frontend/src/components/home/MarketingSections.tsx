import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Quote, Star } from "lucide-react";

export function PromoSplit() {
  return (
    <section className="container-x py-4 lg:py-8">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="relative overflow-hidden rounded-3xl bg-lime p-8 sm:p-10">
          <div className="relative z-10 max-w-sm">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-ink/60">
              Electric collection
            </p>
            <h2 className="mt-3 font-display text-3xl font-semibold leading-[1.02] tracking-tight sm:text-4xl">
              Hills, headwinds, groceries. Handled.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink/70">
              Pedal assistance that feels like you — only with a little more tailwind. Up to 90 km
              of sample range.
            </p>
            <Link href="/products?category=electric-bikes" className="btn-primary mt-6">
              Explore e-bikes <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="pointer-events-none absolute -bottom-10 -right-6 w-[58%] opacity-95 sm:-bottom-8 sm:right-0">
            <div className="relative aspect-[4/3]">
              <Image
                src="/images/products/electric.jpg"
                alt="Cadence electric bicycle"
                fill
                sizes="(max-width: 1024px) 50vw, 30vw"
                className="object-contain object-bottom mix-blend-multiply"
              />
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl bg-white">
          <Image
            src="/images/banners/lifestyle-city.jpg"
            alt="Friends riding city bicycles at sunrise"
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/20 to-transparent" />
          <div className="relative flex min-h-[300px] flex-col justify-end p-8 text-paper sm:min-h-[380px] sm:p-10">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-lime">City & hybrid</p>
            <h2 className="mt-3 max-w-sm font-display text-3xl font-semibold leading-[1.02] tracking-tight sm:text-4xl">
              The long way home, every day.
            </h2>
            <p className="mt-3 max-w-sm text-sm text-paper/70">
              Practical doesn&apos;t have to be boring. Racks, guards and geometry that keeps you
              smiling in traffic.
            </p>
            <Link
              href="/products?category=hybrid-bikes"
              className="mt-6 inline-flex w-fit items-center gap-1.5 rounded-full bg-paper px-5 py-2.5 text-sm font-semibold text-ink"
            >
              Shop commuters <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

const testimonials = [
  {
    quote:
      "The Ridgefire arrived perfectly set up. I rode it straight from the box to my local trail — not a single adjustment needed.",
    name: "Aarav S.",
    detail: "Ridgefire 29 Trail · sample review",
    rating: 5,
  },
  {
    quote:
      "I wanted one bike for commuting and weekend paths. The team asked the right questions and the MetroCross has been flawless.",
    name: "Meera P.",
    detail: "MetroCross 5 · sample review",
    rating: 5,
  },
  {
    quote:
      "The e-bike changed my school run. Quiet motor, sensible lights, and the workshop actually answers the phone.",
    name: "Rohan D.",
    detail: "Volt City E1 · sample review",
    rating: 4,
  },
];

export function Testimonials() {
  return (
    <section className="section bg-white">
      <div className="container-x">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Rider notes</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              Good words from the road.
            </h2>
          </div>
          <p className="max-w-xs text-[11px] leading-relaxed text-ink-400">
            Sample testimonials shown for development. Verified customer reviews appear on each
            product page once real orders exist.
          </p>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {testimonials.map((testimonial) => (
            <figure
              key={testimonial.name}
              className="flex flex-col justify-between rounded-3xl border border-ink/10 bg-paper p-6"
            >
              <div>
                <Quote className="h-7 w-7 text-lime-500" />
                <blockquote className="mt-4 text-[15px] leading-relaxed text-ink-700">
                  “{testimonial.quote}”
                </blockquote>
              </div>
              <figcaption className="mt-6 border-t border-ink/10 pt-4">
                <div className="flex items-center gap-1">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Star
                      key={index}
                      className={`h-3.5 w-3.5 ${
                        index < testimonial.rating ? "fill-amber-400 text-amber-400" : "fill-ink/10 text-ink/10"
                      }`}
                    />
                  ))}
                </div>
                <p className="mt-2 text-sm font-semibold">{testimonial.name}</p>
                <p className="text-xs text-ink-400">{testimonial.detail}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CommunitySection() {
  return (
    <section className="section">
      <div className="container-x">
        <div className="relative overflow-hidden rounded-[2rem] bg-ink text-paper">
          <Image
            src="/images/banners/lifestyle-city.jpg"
            alt="Cyclists sharing a morning ride"
            fill
            sizes="100vw"
            className="object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/70 to-transparent" />
          <div className="relative grid gap-6 p-8 sm:p-12 lg:grid-cols-2 lg:p-16">
            <div className="max-w-lg">
              <p className="eyebrow !text-lime">More than a bike shop</p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                Join the Cadence ride.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-paper/65">
                Group rides, first-time buyer clinics and workshop evenings. Tell us how you ride and
                we will help you find the right fit — no pressure, no jargon.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/contact" className="btn-lime">
                  Talk to us <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/about"
                  className="btn h-11 rounded-full border border-white/25 px-6 text-sm text-paper hover:bg-white/10"
                >
                  Read our story
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function BrandMarquee() {
  const words = ["Mountain", "Road", "Hybrid", "City", "Kids", "Electric"];
  return (
    <div className="overflow-hidden border-y border-ink/10 bg-paper py-4">
      <div className="flex w-max animate-marquee items-center gap-8 whitespace-nowrap">
        {[...words, ...words, ...words, ...words].map((word, index) => (
          <span
            key={`${word}-${index}`}
            className="flex items-center gap-8 font-display text-sm font-semibold uppercase tracking-[0.22em] text-ink-400"
          >
            {word}
            <span className="h-1.5 w-1.5 rounded-full bg-lime-500" />
          </span>
        ))}
      </div>
    </div>
  );
}
