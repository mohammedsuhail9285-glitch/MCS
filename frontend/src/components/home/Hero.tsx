"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { getWhatsAppHref, STORE_CONFIG } from "@/config/store";

const slides = [
  {
    image: "/images/home/hero-1.jpg",
    eyebrow: "New season 2026",
    title: ["Ride further.", "Every single day."],
    cta: "Shop Now",
    href: "/products?newArrival=true",
    align: "left" as const,
  },
  {
    image: "/images/home/hero-2.jpg",
    eyebrow: "Trail ready",
    title: ["Built for the", "rough stuff."],
    cta: "Shop Now",
    href: "/products?category=mountain-bikes",
    align: "right" as const,
  },
];

export function Hero() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setIndex((current) => (current + 1) % slides.length), 6000);
    return () => clearInterval(timer);
  }, []);

  const goTo = (next: number) => setIndex((next + slides.length) % slides.length);

  return (
    <section
      className="relative h-[380px] overflow-hidden bg-black sm:h-[460px] lg:h-[560px]"
      aria-label="Featured collections"
    >
      {slides.map((slide, slideIndex) => {
        const Heading = slideIndex === 0 ? "h1" : "h2";
        return (
          <div
            key={slide.image}
            className={cn(
              "absolute inset-0 transition-opacity duration-700",
              slideIndex === index ? "opacity-100" : "pointer-events-none opacity-0",
            )}
            aria-hidden={slideIndex !== index}
          >
            <Image
              src={slide.image}
              alt=""
              fill
              priority={slideIndex === 0}
              sizes="100vw"
              className="object-cover"
            />
            <div
              className={cn(
                "absolute inset-0",
                slide.align === "left"
                  ? "bg-gradient-to-r from-black/80 via-black/45 to-transparent"
                  : "bg-gradient-to-l from-black/80 via-black/45 to-transparent",
              )}
            />
            <div className="absolute inset-0">
              <div
                className={cn(
                  "container-x mx-auto flex h-full flex-col justify-center gap-4",
                  slide.align === "left" ? "items-start text-left" : "items-end text-right",
                )}
              >
                <span className="inline-block bg-ruby px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-white">
                  {slide.eyebrow}
                </span>
                <Heading className="max-w-xl text-4xl font-black uppercase leading-[0.95] tracking-tight text-white sm:text-5xl lg:text-6xl">
                  {slide.title.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </Heading>
                <Link
                  href={slide.href}
                  className="mt-1 inline-flex h-12 items-center gap-2 bg-white px-8 text-sm font-bold uppercase tracking-wider text-black transition hover:bg-ruby hover:text-white"
                >
                  {slide.cta}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        );
      })}

      <button
        onClick={() => goTo(index - 1)}
        aria-label="Previous slide"
        className="absolute left-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center border border-white/40 bg-black/20 text-white backdrop-blur transition hover:bg-white hover:text-black sm:flex"
      >
        <ArrowLeft className="h-5 w-5" />
      </button>
      <button
        onClick={() => goTo(index + 1)}
        aria-label="Next slide"
        className="absolute right-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center border border-white/40 bg-black/20 text-white backdrop-blur transition hover:bg-white hover:text-black sm:flex"
      >
        <ArrowRight className="h-5 w-5" />
      </button>

      <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-2">
        {slides.map((slide, slideIndex) => (
          <button
            key={slide.image}
            onClick={() => goTo(slideIndex)}
            aria-label={`Go to slide ${slideIndex + 1}`}
            className={cn(
              "h-2.5 rounded-full transition-all",
              slideIndex === index ? "w-7 bg-white" : "w-2.5 bg-white/40 hover:bg-white/70",
            )}
          />
        ))}
      </div>

      {(() => {
        const waHref = getWhatsAppHref(`Hi ${STORE_CONFIG.storeName}, I need help choosing a bicycle.`);
        return waHref ? (
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute bottom-16 right-4 z-20 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white shadow-lg transition hover:bg-emerald-500 sm:bottom-20 sm:right-5"
          >
            <MessageCircle className="h-4 w-4" />
            <span className="hidden sm:inline">WhatsApp Us</span>
          </a>
        ) : (
          <Link
            href="/contact"
            className="absolute bottom-16 right-4 z-20 inline-flex items-center gap-2 rounded-full border border-white/30 bg-black/75 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white backdrop-blur transition hover:bg-ruby sm:bottom-20 sm:right-5"
          >
            <MessageCircle className="h-4 w-4" />
            <span className="hidden sm:inline">Contact Pollachi Store</span>
          </Link>
        );
      })()}
    </section>
  );
}
