"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { ArrowRight, LogOut, User, X } from "lucide-react";
import { useUIStore } from "@/store/ui";
import { useLogout } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import type { User as UserType } from "@/types";

const shopLinks = [
  { name: "All Products", href: "/products" },
  { name: "Mountain Bikes", href: "/products?category=mountain-bikes" },
  { name: "Road Bikes", href: "/products?category=road-bikes" },
  { name: "Hybrid Bikes", href: "/products?category=hybrid-bikes" },
  { name: "City Bikes", href: "/products?category=city-bikes" },
  { name: "Kids' Bikes", href: "/products?category=kids-bikes" },
  { name: "Electric Bikes", href: "/products?category=electric-bikes" },
  { name: "Components", href: "/products?q=components" },
  { name: "Accessories", href: "/products?q=accessories" },
  { name: "Apparel", href: "/products?q=apparel" },
  { name: "Training", href: "/products?q=trainer" },
  { name: "Ride DNA", href: "/ride-dna" },
  { name: "Sale", href: "/products?onSale=true" },
];

const infoLinks = [
  { href: "/services", label: "Bike Service" },
  { href: "/bike-fit", label: "Bike Fit & Sizing" },
  { href: "/rewards", label: "Insider Rewards" },
  { href: "/gift-cards", label: "Gift Cards" },
  { href: "/about", label: "About us" },
  { href: "/contact", label: "Contact" },
  { href: "/faq", label: "FAQs" },
  { href: "/policies/shipping", label: "Shipping" },
  { href: "/policies/returns", label: "Returns" },
];

export function MobileNav({
  categories,
  user,
}: {
  categories: { name: string; slug: string; image: string }[];
  user: UserType | null;
}) {
  const { mobileNavOpen, setMobileNav } = useUIStore();
  const pathname = usePathname();
  const logout = useLogout();

  useEffect(() => setMobileNav(false), [pathname, setMobileNav]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileNav(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileNavOpen, setMobileNav]);

  return (
    <div className={cn("fixed inset-0 z-[70] lg:hidden", !mobileNavOpen && "pointer-events-none")}>
      <div
        className={cn(
          "absolute inset-0 bg-ink/50 backdrop-blur-sm transition-opacity",
          mobileNavOpen ? "opacity-100" : "opacity-0",
        )}
        onClick={() => setMobileNav(false)}
        aria-hidden="true"
      />
      <div
        className={cn(
          "absolute inset-y-0 left-0 flex w-[88%] max-w-sm flex-col bg-paper shadow-lift transition-transform duration-300",
          mobileNavOpen ? "translate-x-0" : "-translate-x-full",
        )}
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
      >
        <div className="flex items-center justify-between border-b border-ink/10 p-5">
          <span className="text-sm font-black uppercase tracking-tight">Bumsonthesaddle</span>
          <button
            onClick={() => setMobileNav(false)}
            className="rounded-full p-2 hover:bg-ink/[0.06]"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          <div className="mb-4 rounded-2xl bg-white p-4">
            {user ? (
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-ink-400">Signed in as</p>
                  <p className="text-sm font-semibold">{user.name}</p>
                </div>
                <Link
                  href={user.role === "ADMIN" ? "/admin" : "/account/profile"}
                  className="rounded-full bg-ink px-3 py-2 text-xs font-semibold text-paper"
                >
                  {user.role === "ADMIN" ? "Dashboard" : "Account"}
                </Link>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-medium text-ink-600">
                  <User className="h-4 w-4" /> Welcome to Bumsonthesaddle
                </div>
                <Link href="/account/login" className="rounded-full bg-ink px-3 py-2 text-xs font-semibold text-paper">
                  Sign in
                </Link>
              </div>
            )}
          </div>

          <p className="eyebrow mb-2">Shop</p>
          <ul className="mb-6 space-y-0.5">
            {shopLinks.map((link) => (
              <li key={link.name}>
                <Link
                  href={link.href}
                  className="flex items-center justify-between rounded-xl px-2 py-2.5 text-[15px] font-medium text-ink transition hover:bg-ink/[0.05]"
                >
                  {link.name}
                  <ArrowRight className="h-4 w-4 text-ink-300" />
                </Link>
              </li>
            ))}
          </ul>

          <p className="eyebrow mb-2">More</p>
          <ul className="mb-6 space-y-0.5">
            {infoLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="block rounded-xl px-2 py-2.5 text-sm text-ink-600 transition hover:bg-ink/[0.05]"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="grid grid-cols-2 gap-2">
            {categories.slice(0, 4).map((category) => (
              <Link
                key={category.slug}
                href={`/products?category=${category.slug}`}
                className="relative aspect-[4/3] overflow-hidden rounded-xl"
              >
                <Image src={category.image} alt={category.name} fill sizes="40vw" className="object-cover" />
                <span className="absolute inset-0 bg-gradient-to-t from-ink/70 to-transparent" />
                <span className="absolute bottom-2 left-2 text-[11px] font-semibold text-white">
                  {category.name}
                </span>
              </Link>
            ))}
          </div>

          {user ? (
            <button
              onClick={() => logout.mutate()}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-ink/15 py-3 text-sm font-medium text-ink-600"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
