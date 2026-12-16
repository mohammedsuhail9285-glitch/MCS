import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Bike, HeartHandshake, Leaf, Wrench } from "lucide-react";

export const metadata: Metadata = {
  title: "About us",
  description:
    "BUMSONTHESADDLE is an independent bicycle shop built around real riders, honest advice and properly assembled bicycles.",
  alternates: { canonical: "/about" },
};

const values = [
  {
    icon: Bike,
    title: "Ride first",
    text: "Every product decision starts with a ride. If we would not ride it, we do not sell it.",
  },
  {
    icon: Wrench,
    title: "Build it properly",
    text: "Wheels tensioned, gears indexed, brakes bedded in. A bicycle should feel right from day one.",
  },
  {
    icon: HeartHandshake,
    title: "Advice without ego",
    text: "No jargon, no upselling. We ask how you ride, then recommend what actually fits.",
  },
  {
    icon: Leaf,
    title: "Keep bikes alive",
    text: "Servicing, spares and honest repair advice — because the most sustainable bike is the one you already own.",
  },
];

export default function AboutPage() {
  return (
    <div>
      <section className="relative overflow-hidden bg-ink text-paper">
        <Image
          src="/images/banners/lifestyle-city.jpg"
          alt="Friends riding together at sunrise"
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/75 to-ink/20" />
        <div className="container-x relative py-20 lg:py-28">
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-lime">Our story</p>
          <h1 className="mt-4 max-w-2xl font-display text-4xl font-semibold leading-[1.02] tracking-tight sm:text-5xl lg:text-6xl">
            A bicycle shop for people who actually ride.
          </h1>
          <p className="mt-5 max-w-xl text-sm leading-relaxed text-paper/70">
            BUMSONTHESADDLE is an independent, rider-owned shop. We stock a considered range across
            mountain, road, hybrid, city, kids and electric — and we build every bicycle by hand
            before it leaves us.
          </p>
          <Link href="/products" className="btn-lime mt-8">
            Explore the collection <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section className="container-x py-16 lg:py-24">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl">
            <Image
              src="/images/banners/workshop.jpg"
              alt="Bicycle mechanic at work"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
          <div>
            <p className="eyebrow">Why we exist</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              The best bike is the one you want to ride.
            </h2>
            <div className="prose-cadence mt-4">
              <p>
                We started Bumsonthesaddle after years of watching people buy the wrong bicycle — too much
                bike, too little bike, or a bike that never quite fit. The result is usually the
                same: it sits in the garage.
              </p>
              <p>
                Our approach is simpler. We ask where you ride, how often, and what you want the
                bicycle to do. Then we help you choose something you will genuinely use.
              </p>
              <p>
                This website is a demonstration store built for a fictional version of that shop.
                Product data, reviews and business details are sample placeholders — but the
                storefront, backend and purchase flows are real and fully functional.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white py-16 lg:py-24">
        <div className="container-x">
          <div className="max-w-2xl">
            <p className="eyebrow">What we stand for</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              Four things we refuse to compromise on.
            </h2>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {values.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-3xl border border-ink/10 bg-paper p-5">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ink text-lime">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-ink-500">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-x py-16 lg:py-24">
        <div className="grid gap-6 rounded-3xl bg-ink p-8 text-paper sm:p-12 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div>
            <p className="eyebrow !text-lime">Visit the workshop</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight">
              Come in for a fit, a service, or just a chat.
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-paper/65">
              Shop details on this site are placeholders, but the spirit is real: good coffee,
              honest advice, and a stand to put your bike on.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/contact" className="btn-lime">
                Contact the shop <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/products?category=electric-bikes"
                className="btn h-11 rounded-full border border-white/25 px-6 text-sm text-paper hover:bg-white/10"
              >
                Explore electric
              </Link>
            </div>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
            <Image
              src="/images/banners/detail-drivetrain.jpg"
              alt="Close-up of a bicycle drivetrain"
              fill
              sizes="(max-width: 1024px) 100vw, 40vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
