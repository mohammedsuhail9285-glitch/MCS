"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  Bike,
  ChevronDown,
  CreditCard,
  FileText,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  Truck,
  User,
  Wrench,
} from "lucide-react";
import { useUIStore } from "@/store/ui";
import { useMe } from "@/hooks/useAuth";
import { useCart } from "@/hooks/useCart";
import { useWishlist } from "@/hooks/useWishlist";
import { useMounted } from "@/hooks/useMounted";
import { STORE_CONFIG } from "@/config/store";
import { cn } from "@/lib/utils";
import { MobileNav } from "./MobileNav";
import { SearchOverlay } from "./SearchOverlay";

type NavLink = { label: string; href: string };

type NavItem = {
  label: string;
  href: string;
  accent?: boolean;
  columns?: { title: string; links: NavLink[] }[];
  promo?: { eyebrow: string; title: string; href: string; image: string };
};

const categories = [
  { name: "Mountain Bikes", slug: "mountain-bikes", image: "/images/categories/mountain.jpg" },
  { name: "Road Bikes", slug: "road-bikes", image: "/images/categories/road.jpg" },
  { name: "Hybrid Bikes", slug: "hybrid-bikes", image: "/images/categories/hybrid.jpg" },
  { name: "City Bikes", slug: "city-bikes", image: "/images/categories/city.jpg" },
  { name: "Kids' Bikes", slug: "kids-bikes", image: "/images/categories/kids.jpg" },
  { name: "Electric Bikes", slug: "electric-bikes", image: "/images/categories/electric.jpg" },
];

const navItems: NavItem[] = [
  {
    label: "Bicycles",
    href: "/products",
    columns: [
      {
        title: "Road & Gravel",
        links: [
          { label: "Road Bikes", href: "/products?category=road-bikes" },
          { label: "Gravel Bikes", href: "/products?q=gravel" },
          { label: "Performance Road", href: "/products?category=road-bikes&sort=price-desc" },
        ],
      },
      {
        title: "Off Road",
        links: [
          { label: "Mountain Bikes", href: "/products?category=mountain-bikes" },
          { label: "Hybrid Bikes", href: "/products?category=hybrid-bikes" },
        ],
      },
      {
        title: "City & Family",
        links: [
          { label: "City Bikes", href: "/products?category=city-bikes" },
          { label: "Kids Bikes", href: "/products?category=kids-bikes" },
          { label: "Electric Bikes", href: "/products?category=electric-bikes" },
        ],
      },
    ],
    promo: {
      eyebrow: "New in",
      title: "Latest arrivals",
      href: "/products?newArrival=true",
      image: "/images/banners/detail-drivetrain.jpg",
    },
  },
  {
    label: "Components",
    href: "/products?q=components",
    columns: [
      {
        title: "Drivetrain",
        links: [
          { label: "Derailleurs", href: "/products?q=derailleur" },
          { label: "Cassettes & Chains", href: "/products?q=cassette" },
          { label: "Cranksets", href: "/products?q=crankset" },
        ],
      },
      {
        title: "Wheels & Tyres",
        links: [
          { label: "Wheelsets", href: "/products?q=wheelset" },
          { label: "Tyres", href: "/products?q=tyre" },
          { label: "Tubes", href: "/products?q=tube" },
        ],
      },
      {
        title: "Brakes & Pedals",
        links: [
          { label: "Brake Sets", href: "/products?q=brake" },
          { label: "Clipless Pedals", href: "/products?q=pedal" },
        ],
      },
    ],
    promo: {
      eyebrow: "Workshop pick",
      title: "Drivetrain upgrades",
      href: "/products?q=drivetrain",
      image: "/images/banners/workshop.jpg",
    },
  },
  {
    label: "Accessories",
    href: "/products?q=accessories",
    columns: [
      {
        title: "Ride Essentials",
        links: [
          { label: "Lights", href: "/products?q=light" },
          { label: "Pumps", href: "/products?q=pump" },
          { label: "Tools & Care", href: "/products?q=care" },
        ],
      },
      {
        title: "On the Bike",
        links: [
          { label: "Bottle Cages", href: "/products?q=bottle" },
          { label: "Saddle Bags", href: "/products?q=bag" },
          { label: "Mudguards", href: "/products?q=mudguard" },
        ],
      },
      {
        title: "Carry & Lock",
        links: [
          { label: "Backpacks", href: "/products?q=backpack" },
          { label: "Locks", href: "/products?q=lock" },
          { label: "Racks", href: "/products?q=rack" },
        ],
      },
    ],
    promo: {
      eyebrow: "Must have",
      title: "Lights for every ride",
      href: "/products?q=light",
      image: "/images/banners/lifestyle-city.jpg",
    },
  },
  {
    label: "Apparel",
    href: "/products?q=apparel",
    columns: [
      {
        title: "Clothing",
        links: [
          { label: "Jerseys", href: "/products?q=jersey" },
          { label: "Shorts & Bibs", href: "/products?q=shorts" },
          { label: "Jackets", href: "/products?q=jacket" },
        ],
      },
      {
        title: "Protection",
        links: [
          { label: "Helmets", href: "/products?q=helmet" },
          { label: "Gloves", href: "/products?q=gloves" },
          { label: "Warmers", href: "/products?q=warmer" },
        ],
      },
      {
        title: "Footwear & Eyewear",
        links: [
          { label: "Cycling Shoes", href: "/products?q=shoes" },
          { label: "Socks", href: "/products?q=socks" },
          { label: "Sunglasses", href: "/products?q=sunglasses" },
        ],
      },
    ],
    promo: {
      eyebrow: "Fresh kit",
      title: "New season apparel",
      href: "/products?q=apparel",
      image: "/images/banners/hero.jpg",
    },
  },
  { label: "Training", href: "/products?q=trainer" },
  {
    label: "Brands",
    href: "/products",
    columns: [
      {
        title: "Proudly Indian",
        links: [
          { label: "Hero Cycles", href: "/products?brand=Hero+Cycles" },
          { label: "Hercules", href: "/products?brand=Hercules" },
          { label: "Montra", href: "/products?brand=Montra" },
          { label: "Firefox", href: "/products?brand=Firefox" },
        ],
      },
      {
        title: "Stocked Global & Value",
        links: [
          { label: "Phoenix", href: "/products?brand=Phoenix" },
          { label: "Giant", href: "/products?brand=Giant" },
          { label: "Trek", href: "/products?brand=Trek" },
        ],
      },
      {
        title: "Components & Gear",
        links: [
          { label: "Shimano", href: "/products?brand=Shimano" },
          { label: "Giro", href: "/products?brand=Giro" },
          { label: "Kryptonite", href: "/products?brand=Kryptonite" },
        ],
      },
    ],
    promo: {
      eyebrow: "Since 1995",
      title: "Authorized Pollachi Dealer",
      href: "/products",
      image: "/images/banners/hero.jpg",
    },
  },
  { label: "Ride DNA", href: "/ride-dna" },
  { label: "Services", href: "/services" },
];

const usps: { icon: typeof Bike; label: string; href: string }[] = [
  { icon: Bike, label: STORE_CONFIG.topBarPromises[0], href: "/policies/shipping" },
  { icon: Truck, label: STORE_CONFIG.topBarPromises[1], href: "/policies/shipping" },
  { icon: CreditCard, label: STORE_CONFIG.topBarPromises[2], href: "/faq" },
  { icon: FileText, label: STORE_CONFIG.topBarPromises[3], href: "/faq" },
  { icon: Wrench, label: STORE_CONFIG.topBarPromises[4], href: "/services" },
];

export function Header({ announcement }: { announcement: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const mounted = useMounted();
  const { data: user } = useMe();
  const { data: cart } = useCart();
  const { data: wishlist } = useWishlist();
  const { openCart, setMobileNav, setSearch } = useUIStore();
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [query, setQuery] = useState("");
  const [uspIndex, setUspIndex] = useState(0);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpenIndex(null);
  }, [pathname]);

  useEffect(() => {
    const timer = setInterval(() => setUspIndex((index) => (index + 1) % usps.length), 3500);
    return () => clearInterval(timer);
  }, []);

  const openDropdown = (index: number) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpenIndex(index);
  };

  const scheduleClose = () => {
    closeTimer.current = setTimeout(() => setOpenIndex(null), 160);
  };

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const q = query.trim();
    if (!q) return;
    setOpenIndex(null);
    router.push(`/search?q=${encodeURIComponent(q)}`);
  };

  const cartCount = mounted ? cart?.itemCount ?? 0 : 0;
  const wishlistCount = mounted ? wishlist?.items.length ?? 0 : 0;
  const openItem = openIndex !== null ? navItems[openIndex] : null;

  return (
    <>
      <div className="bg-black text-white">
        <div className="container-x flex h-8 items-center text-[11px] font-medium tracking-wide sm:text-xs">
          <div className="hidden w-full items-center justify-center divide-x divide-white/20 md:flex">
            {usps.map(({ icon: Icon, label, href }) => (
              <Link
                key={label}
                href={href}
                className="flex items-center gap-1.5 px-4 transition hover:text-white/70"
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="whitespace-nowrap">{label}</span>
              </Link>
            ))}
          </div>
          <div className="flex w-full items-center justify-center gap-2 md:hidden">
            {(() => {
              const ActiveIcon = usps[uspIndex % usps.length].icon;
              return <ActiveIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
            })()}
            <span className="truncate">
              {uspIndex === 0 ? announcement || usps[0].label : usps[uspIndex].label}
            </span>
          </div>
        </div>
      </div>

      <header
        className={cn(
          "sticky top-0 z-50 border-b border-black/10 bg-white transition-shadow",
          scrolled && "shadow-[0_8px_30px_-24px_rgba(11,15,14,0.45)]",
        )}
        onMouseLeave={scheduleClose}
      >
        <div className="container-x flex h-16 items-center gap-3 lg:h-[72px]">
          <button
            className="-ml-2 p-2 text-ink transition hover:bg-black/[0.05] lg:hidden"
            onClick={() => setMobileNav(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link
            href="/"
            className="shrink-0 leading-none"
            aria-label={`${STORE_CONFIG.storeName} home`}
          >
            <Image
              src="/logo/logo.svg"
              alt={STORE_CONFIG.storeName}
              width={200}
              height={32}
              priority
              className="h-8 w-auto sm:h-9"
            />
          </Link>

          <nav className="ml-2 hidden min-w-0 items-center gap-0.5 lg:flex xl:ml-4" aria-label="Main navigation">
            {navItems.map((item, index) => (
              <Link
                key={item.label}
                href={item.href}
                className={cn(
                  "flex shrink-0 items-center gap-1 whitespace-nowrap px-2 py-2 text-[12px] font-bold uppercase tracking-wide transition hover:text-ruby xl:px-3 xl:text-[13px]",
                  item.accent ? "text-ruby" : "text-ink",
                  item.columns && openIndex === index && "text-ruby",
                )}
                onMouseEnter={() => (item.columns ? openDropdown(index) : scheduleClose())}
                onFocus={() => item.columns && openDropdown(index)}
                onClick={() => setOpenIndex(null)}
              >
                {item.label}
                {item.columns ? (
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 transition-transform",
                      openIndex === index && "rotate-180",
                    )}
                    aria-hidden="true"
                  />
                ) : null}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1.5">
            <form
              onSubmit={submitSearch}
              className="hidden h-9 w-36 items-center gap-2 rounded-md border border-black/15 bg-gray-50 px-3 transition focus-within:border-black md:flex lg:w-40 xl:w-52"
              role="search"
            >
              <Search className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search bikes & gear…"
                aria-label="Search products"
                className="h-full w-full min-w-0 bg-transparent text-sm text-ink outline-none placeholder:text-gray-400"
              />
            </form>
            <button
              className="rounded-md p-2.5 text-ink transition hover:bg-black/[0.05] md:hidden"
              onClick={() => setSearch(true)}
              aria-label="Search"
            >
              <Search className="h-5 w-5" />
            </button>
            <Link
              href={user ? "/account/profile" : "/account/login"}
              className="hidden rounded-md p-2.5 text-ink transition hover:bg-black/[0.05] sm:block"
              aria-label={user ? "Your account" : "Sign in"}
            >
              {mounted && user ? (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-black text-[10px] font-bold text-white">
                  {user.name.charAt(0).toUpperCase()}
                </span>
              ) : (
                <User className="h-5 w-5" />
              )}
            </Link>
            <Link
              href="/wishlist"
              className="relative hidden rounded-md p-2.5 text-ink transition hover:bg-black/[0.05] sm:block"
              aria-label="Wishlist"
            >
              <Heart className="h-5 w-5" />
              {wishlistCount > 0 ? (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-ruby px-1 text-[9px] font-bold text-white">
                  {wishlistCount}
                </span>
              ) : null}
            </Link>
            <button
              className="relative rounded-md p-2.5 text-ink transition hover:bg-black/[0.05]"
              onClick={() => {
                if (user) openCart();
                else router.push("/account/login?next=/cart");
              }}
              aria-label="Open cart"
            >
              <ShoppingBag className="h-5 w-5" />
              {cartCount > 0 ? (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-ruby px-1 text-[9px] font-bold text-white">
                  {cartCount}
                </span>
              ) : null}
            </button>
          </div>
        </div>

        {openItem?.columns ? (
          <div
            className="absolute inset-x-0 top-full hidden border-b border-black/10 bg-white shadow-lift lg:block"
            onMouseEnter={() => openIndex !== null && openDropdown(openIndex)}
            onMouseLeave={scheduleClose}
          >
            <div className="container-x grid grid-cols-3 gap-10 py-8 xl:grid-cols-[repeat(3,minmax(0,1fr))_300px]">
              {openItem.columns.map((column) => (
                <div key={column.title}>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ruby">
                    {column.title}
                  </p>
                  <ul className="mt-3 space-y-2">
                    {column.links.map((link) => (
                      <li key={link.label}>
                        <Link
                          href={link.href}
                          onClick={() => setOpenIndex(null)}
                          className="text-sm font-medium text-ink-600 transition hover:text-ruby"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              {openItem.promo ? (
                <Link
                  href={openItem.promo.href}
                  onClick={() => setOpenIndex(null)}
                  className="group relative hidden h-44 overflow-hidden rounded-md bg-black xl:block"
                >
                  <Image
                    src={openItem.promo.image}
                    alt=""
                    fill
                    sizes="300px"
                    className="object-cover opacity-70 transition duration-500 group-hover:scale-105"
                  />
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4">
                    <span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-ruby">
                      {openItem.promo.eyebrow}
                    </span>
                    <span className="mt-1 flex items-center gap-1 text-sm font-bold uppercase text-white">
                      {openItem.promo.title}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </span>
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}
      </header>

      <MobileNav categories={categories} user={user ?? null} />
      <SearchOverlay />
    </>
  );
}
