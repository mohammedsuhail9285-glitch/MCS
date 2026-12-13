import Link from "next/link";
import Image from "next/image";
import {
  Facebook,
  Instagram,
  Mail,
  MapPin,
  Phone,
  Youtube,
} from "lucide-react";
import { NewsletterForm } from "@/components/forms/NewsletterForm";
import type { StoreSettings } from "@/types";

const shop = [
  { label: "All bicycles", href: "/products" },
  { label: "Mountain bikes", href: "/products?category=mountain-bikes" },
  { label: "Road bikes", href: "/products?category=road-bikes" },
  { label: "Electric bikes", href: "/products?category=electric-bikes" },
  { label: "Kids' bikes", href: "/products?category=kids-bikes" },
  { label: "Compare bicycles", href: "/compare" },
];

const support = [
  { label: "Contact us", href: "/contact" },
  { label: "FAQs", href: "/faq" },
  { label: "Shipping policy", href: "/policies/shipping" },
  { label: "Returns & refunds", href: "/policies/returns" },
  { label: "Order tracking", href: "/account/orders" },
];

const company = [
  { label: "Our story", href: "/about" },
  { label: "Privacy policy", href: "/policies/privacy" },
  { label: "Terms & conditions", href: "/policies/terms" },
  { label: "Wishlist", href: "/wishlist" },
  { label: "Your account", href: "/account/profile" },
];

export function Footer({ settings }: { settings: Partial<StoreSettings> | null }) {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-24 bg-ink text-paper">
      <div className="border-b border-white/10">
        <div className="container-x flex flex-col gap-6 py-10 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
              Get the good stuff.
            </h2>
            <p className="mt-2 max-w-md text-sm text-paper/60">
              New arrivals, workshop notes and route ideas. One considered email a month — no noise.
            </p>
          </div>
          <NewsletterForm compact />
        </div>
      </div>

      <div className="container-x grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Image src="/logo/logo-light.svg" alt="Cadence Cycles" width={150} height={33} className="h-9 w-auto" />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-paper/60">
            An independent bicycle shop for mountain, road, hybrid, city, kids&apos; and electric
            bikes. Every bicycle is assembled and checked by hand before it leaves us.
          </p>
          <div className="mt-5 space-y-2 text-sm text-paper/70">
            <p className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
              {settings?.address || "Placeholder address — update in Admin → Settings"}
            </p>
            <p className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0 text-lime" />
              {settings?.supportPhone || "+91 00000 00000"}
            </p>
            <p className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 text-lime" />
              {settings?.supportEmail || "hello@cadencecycles.example"}
            </p>
          </div>
          <div className="mt-5 flex gap-2">
            {[
              { href: settings?.instagram || "https://instagram.com", Icon: Instagram, label: "Instagram" },
              { href: settings?.facebook || "https://facebook.com", Icon: Facebook, label: "Facebook" },
              { href: settings?.youtube || "https://youtube.com", Icon: Youtube, label: "YouTube" },
            ].map(({ href, Icon, label }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="rounded-full border border-white/15 p-2 text-paper/70 transition hover:border-lime hover:text-lime"
              >
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>

        <div>
          <p className="eyebrow !text-paper/40">Shop</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            {shop.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-paper/70 transition hover:text-lime">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="eyebrow !text-paper/40">Support</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            {support.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-paper/70 transition hover:text-lime">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="eyebrow !text-paper/40">Company</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            {company.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-paper/70 transition hover:text-lime">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-4 py-6 text-xs text-paper/50 md:flex-row md:items-center md:justify-between">
          <p>
            © {year} {settings?.storeName || "Cadence Cycles"}. Original demo store — business details are
            placeholders.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-paper/40">Secure payments</span>
            {["UPI", "Visa", "Mastercard", "RuPay", "COD"].map((method) => (
              <span
                key={method}
                className="rounded border border-white/15 px-2 py-1 text-[10px] font-semibold tracking-wide text-paper/70"
              >
                {method}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
