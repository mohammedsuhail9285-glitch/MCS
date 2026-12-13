"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import Image from "next/image";
import { useUIStore } from "@/store/ui";
import { useMe } from "@/hooks/useAuth";
import { useCart } from "@/hooks/useCart";
import { useWishlist } from "@/hooks/useWishlist";
import { useMounted } from "@/hooks/useMounted";
import { cn } from "@/lib/utils";
import { MobileNav } from "./MobileNav";
import { SearchOverlay } from "./SearchOverlay";

const categories = [
  { name: "Mountain Bikes", slug: "mountain-bikes", image: "/images/categories/mountain.jpg" },
  { name: "Road Bikes", slug: "road-bikes", image: "/images/categories/road.jpg" },
  { name: "Hybrid Bikes", slug: "hybrid-bikes", image: "/images/categories/hybrid.jpg" },
  { name: "City Bikes", slug: "city-bikes", image: "/images/categories/city.jpg" },
  { name: "Kids' Bikes", slug: "kids-bikes", image: "/images/categories/kids.jpg" },
  { name: "Electric Bikes", slug: "electric-bikes", image: "/images/categories/electric.jpg" },
];

const primaryLinks = [
  { href: "/products", label: "All Bicycles" },
  { href: "/products?category=mountain-bikes", label: "Mountain" },
  { href: "/products?category=road-bikes", label: "Road" },
  { href: "/products?category=hybrid-bikes", label: "Hybrid" },
  { href: "/products?category=city-bikes", label: "City" },
  { href: "/products?category=kids-bikes", label: "Kids" },
  { href: "/products?category=electric-bikes", label: "Electric" },
];

export function Header({ announcement }: { announcement: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const mounted = useMounted();
  const { data: user } = useMe();
  const { data: cart } = useCart();
  const { data: wishlist } = useWishlist();
  const { openCart, setMobileNav, setSearch } = useUIStore();
  const [megaOpen, setMegaOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMegaOpen(false);
  }, [pathname]);

  const cartCount = mounted ? cart?.itemCount ?? 0 : 0;
  const wishlistCount = mounted ? wishlist?.items.length ?? 0 : 0;

  return (
    <>
      <div className="bg-ink text-paper">
        <div className="container-x flex h-9 items-center justify-center gap-3 text-center text-[11px] font-medium tracking-wide">
          <span className="hidden h-1.5 w-1.5 rounded-full bg-lime sm:block" />
          <span className="truncate">{announcement}</span>
          <Link href="/products?bestseller=true" className="hidden shrink-0 text-lime hover:underline sm:inline">
            Shop bestsellers
          </Link>
        </div>
      </div>

      <header
        className={cn(
          "sticky top-0 z-50 border-b border-ink/10 bg-paper/95 backdrop-blur-md transition-shadow",
          scrolled && "shadow-[0_8px_30px_-24px_rgba(11,15,14,0.5)]",
        )}
        onMouseLeave={() => {
          closeTimer.current = setTimeout(() => setMegaOpen(false), 120);
        }}
      >
        <div className="container-x flex h-[68px] items-center justify-between gap-3 lg:h-[76px]">
          <div className="flex items-center gap-2 lg:gap-6">
            <button
              className="rounded-full p-2 text-ink transition hover:bg-ink/[0.06] lg:hidden"
              onClick={() => setMobileNav(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link href="/" className="shrink-0" aria-label="Cadence Cycles home">
              <Image
                src="/logo/logo.svg"
                alt="Cadence Cycles"
                width={150}
                height={33}
                priority
                className="h-8 w-auto sm:h-9"
              />
            </Link>
          </div>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
            <div
              className="relative"
              onMouseEnter={() => {
                if (closeTimer.current) clearTimeout(closeTimer.current);
                setMegaOpen(true);
              }}
            >
              <button
                className="flex items-center gap-1 rounded-full px-3 py-2 text-[13px] font-semibold text-ink transition hover:bg-ink/[0.05]"
                aria-expanded={megaOpen}
                onClick={() => setMegaOpen((open) => !open)}
              >
                Bicycles <ChevronDown className={cn("h-3.5 w-3.5 transition", megaOpen && "rotate-180")} />
              </button>
              <div
                className={cn(
                  "absolute left-1/2 top-full w-[720px] -translate-x-1/2 pt-3 transition-all duration-200",
                  megaOpen ? "visible translate-y-0 opacity-100" : "invisible -translate-y-1 opacity-0",
                )}
              >
                <div className="overflow-hidden rounded-3xl border border-ink/10 bg-white p-6 shadow-lift">
                  <div className="grid grid-cols-4 gap-6">
                    <div className="col-span-3 grid grid-cols-2 gap-2">
                      {categories.map((category) => (
                        <Link
                          key={category.slug}
                          href={`/products?category=${category.slug}`}
                          className="flex items-center gap-3 rounded-2xl p-2.5 transition hover:bg-paper"
                        >
                          <span className="relative h-14 w-16 shrink-0 overflow-hidden rounded-xl bg-paper">
                            <Image
                              src={category.image}
                              alt=""
                              fill
                              sizes="64px"
                              className="object-cover"
                            />
                          </span>
                          <span>
                            <span className="block text-sm font-semibold">{category.name}</span>
                            <span className="text-xs text-ink-400">Explore range</span>
                          </span>
                        </Link>
                      ))}
                    </div>
                    <div className="col-span-1">
                      <Link
                        href="/products?newArrival=true"
                        className="group relative block h-full min-h-[190px] overflow-hidden rounded-2xl bg-ink text-paper"
                      >
                        <Image
                          src="/images/banners/detail-drivetrain.jpg"
                          alt="New season bicycles"
                          fill
                          sizes="280px"
                          className="object-cover opacity-60 transition duration-500 group-hover:scale-105"
                        />
                        <div className="relative flex h-full flex-col justify-end p-4">
                          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-lime">
                            New in
                          </span>
                          <span className="mt-1 font-display text-lg font-semibold leading-tight">
                            The latest arrivals
                          </span>
                        </div>
                      </Link>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-ink/10 pt-3 text-xs">
                    <Link href="/products" className="font-semibold text-ink hover:underline">
                      Shop all bicycles →
                    </Link>
                    <Link href="/compare" className="text-ink-500 hover:text-ink">
                      Compare bicycles
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {primaryLinks.slice(1).map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="rounded-full px-3 py-2 text-[13px] font-medium text-ink-600 transition hover:bg-ink/[0.05] hover:text-ink"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/about"
              className="rounded-full px-3 py-2 text-[13px] font-medium text-ink-600 transition hover:bg-ink/[0.05] hover:text-ink"
            >
              About
            </Link>
          </nav>

          <div className="flex items-center gap-0.5 sm:gap-1">
            <button
              className="rounded-full p-2.5 text-ink transition hover:bg-ink/[0.06]"
              onClick={() => setSearch(true)}
              aria-label="Search bicycles"
            >
              <Search className="h-[18px] w-[18px]" />
            </button>
            <Link
              href={user ? "/account/profile" : "/account/login"}
              className="hidden rounded-full p-2.5 text-ink transition hover:bg-ink/[0.06] sm:block"
              aria-label={user ? "Your account" : "Sign in"}
            >
              {mounted && user ? (
                <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-ink text-[9px] font-bold text-lime">
                  {user.name.charAt(0).toUpperCase()}
                </span>
              ) : (
                <User className="h-[18px] w-[18px]" />
              )}
            </Link>
            <Link
              href="/wishlist"
              className="relative hidden rounded-full p-2.5 text-ink transition hover:bg-ink/[0.06] sm:block"
              aria-label="Wishlist"
            >
              <Heart className="h-[18px] w-[18px]" />
              {wishlistCount > 0 ? (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-flame px-1 text-[9px] font-bold text-white">
                  {wishlistCount}
                </span>
              ) : null}
            </Link>
            <button
              className="relative rounded-full p-2.5 text-ink transition hover:bg-ink/[0.06]"
              onClick={() => {
                if (user) openCart();
                else router.push("/account/login?next=/cart");
              }}
              aria-label="Open cart"
            >
              <ShoppingBag className="h-[18px] w-[18px]" />
              {cartCount > 0 ? (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-lime px-1 text-[9px] font-bold text-ink">
                  {cartCount}
                </span>
              ) : null}
            </button>
          </div>
        </div>
      </header>

      <MobileNav categories={categories} user={user ?? null} />
      <SearchOverlay />
    </>
  );
}
