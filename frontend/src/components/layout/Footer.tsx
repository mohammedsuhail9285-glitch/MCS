import Link from "next/link";
import Image from "next/image";
import { Clock, Facebook, Instagram, Mail, MapPin, Phone, Youtube } from "lucide-react";
import { NewsletterForm } from "@/components/forms/NewsletterForm";
import { getTelHref, STORE_CONFIG } from "@/config/store";
import type { StoreSettings } from "@/types";

const shop = [
  { label: "Mountain Bikes", href: "/products?category=mountain-bikes" },
  { label: "Road Bikes", href: "/products?category=road-bikes" },
  { label: "Hybrid Bikes", href: "/products?category=hybrid-bikes" },
  { label: "City Bikes", href: "/products?category=city-bikes" },
  { label: "Kids Bikes", href: "/products?category=kids-bikes" },
  { label: "Electric Bikes", href: "/products?category=electric-bikes" },
];

const gear = [
  { label: "Components", href: "/products?q=components" },
  { label: "Accessories", href: "/products?q=accessories" },
  { label: "Apparel", href: "/products?q=apparel" },
  { label: "Training", href: "/products?q=training" },
  { label: "New Arrivals", href: "/products?newArrival=true" },
  { label: "Sale", href: "/products?onSale=true" },
];

const support = [
  { label: "Bike Service & Workshop", href: "/services" },
  { label: "Bike Fit", href: "/bike-fit" },
  { label: "Ride DNA Match", href: "/ride-dna" },
  { label: "Contact Us", href: "/contact" },
  { label: "FAQs", href: "/faq" },
  { label: "Shipping & Boxed Bikes", href: "/policies/shipping" },
  { label: "Returns & Refunds", href: "/policies/returns" },
  { label: "Warranty Policy", href: "/policies/warranty" },
  { label: "Track Your Order", href: "/account/orders" },
];

const company = [
  { label: "About Us", href: "/about" },
  { label: "Compare Bicycles", href: "/compare" },
  { label: "Insider Rewards", href: "/rewards" },
  { label: "Gift Cards", href: "/gift-cards" },
  { label: "Privacy Policy", href: "/policies/privacy" },
  { label: "Terms & Conditions", href: "/policies/terms" },
  { label: "Wishlist", href: "/wishlist" },
  { label: "My Account", href: "/account/profile" },
];

function FooterColumn({
  title,
  links,
  className,
}: {
  title: string;
  links: { label: string; href: string }[];
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-ruby">{title}</p>
      <ul className="mt-4 space-y-2.5 text-sm">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="text-zinc-300 transition hover:text-white">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Footer({ settings }: { settings: Partial<StoreSettings> | null }) {
  const year = new Date().getFullYear();
  const supportEmail = settings?.supportEmail?.trim() || STORE_CONFIG.email;
  const supportPhone = settings?.supportPhone?.trim() || STORE_CONFIG.phone;
  const gstin = settings?.gstin?.trim() || STORE_CONFIG.gstin;

  const socials = [
    { href: settings?.instagram?.trim() || STORE_CONFIG.social.instagram, Icon: Instagram, label: "Instagram" },
    { href: settings?.facebook?.trim() || STORE_CONFIG.social.facebook, Icon: Facebook, label: "Facebook" },
    { href: settings?.youtube?.trim() || STORE_CONFIG.social.youtube, Icon: Youtube, label: "YouTube" },
  ].filter((s) => Boolean(s.href));

  return (
    <footer className="mt-16 bg-black text-white">
      <div className="border-b border-white/10">
        <div className="container-x flex flex-col items-center gap-6 py-12 text-center">
          <p className="text-3xl font-black uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl">
            {STORE_CONFIG.tagline}
          </p>
          {socials.length > 0 && (
            <div className="flex items-center gap-3">
              {socials.map(({ href, Icon, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 text-white/80 transition hover:border-white hover:bg-white hover:text-black"
                >
                  <Icon className="h-5 w-5" />
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="border-b border-white/10">
        <div className="container-x flex flex-col gap-5 py-8 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-black uppercase tracking-tight sm:text-2xl">Join the ride</h2>
            <p className="mt-1 text-sm text-zinc-300">
              New arrivals, restocks and ride stories from Pollachi — straight to your inbox.
            </p>
          </div>
          <NewsletterForm compact />
        </div>
      </div>

      <div className="container-x grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Link href="/" className="inline-block">
            <Image
              src="/logo/logo-light.svg"
              alt={STORE_CONFIG.storeName}
              width={210}
              height={33}
              style={{ width: "auto" }}
              className="h-9"
            />
          </Link>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-zinc-300">
            Serving riders in Pollachi and across India since {STORE_CONFIG.establishedYear}.
            Bicycles, spares, accessories, and expert workshop care.
          </p>
          <div className="mt-4 space-y-2.5 text-sm text-zinc-200">
            <a
              href={STORE_CONFIG.mapsDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-2 transition hover:text-white"
            >
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ruby" />
              <span>
                {settings?.address?.trim() || STORE_CONFIG.addressLine}, {STORE_CONFIG.city},{" "}
                {STORE_CONFIG.state} {STORE_CONFIG.pincode}
              </span>
            </a>
            <a href={getTelHref()} className="flex items-center gap-2 transition hover:text-white">
              <Phone className="h-4 w-4 shrink-0 text-ruby" />
              <span>
                {supportPhone} ({STORE_CONFIG.phoneDisplay})
              </span>
            </a>
            {supportEmail && (
              <a
                href={`mailto:${supportEmail}`}
                className="flex items-center gap-2 transition hover:text-white"
              >
                <Mail className="h-4 w-4 shrink-0 text-ruby" />
                <span>{supportEmail}</span>
              </a>
            )}
            <p className="flex items-start gap-2 text-xs text-zinc-300">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-ruby" />
              <span>
                Mon–Sat: {STORE_CONFIG.openingHours.monSat} · Sun: {STORE_CONFIG.openingHours.sun}
              </span>
            </p>
          </div>
        </div>

        <FooterColumn title="Shop" links={shop} className="lg:col-span-2" />
        <FooterColumn title="Gear" links={gear} className="lg:col-span-2" />
        <FooterColumn title="Support" links={support} className="lg:col-span-2" />
        <FooterColumn title="Company" links={company} className="lg:col-span-2" />
      </div>

      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-4 py-6 text-xs text-zinc-400 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <p>
              © {year} {STORE_CONFIG.storeName}. All rights reserved.
            </p>
            {gstin && <p className="text-[11px] text-zinc-400">GSTIN: {gstin}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 uppercase tracking-wider text-zinc-400">Secure payments</span>
            {["UPI", "Visa", "Mastercard", "RuPay", "Amex", "Net Banking", "EMI", "COD"].map(
              (method) => (
                <span
                  key={method}
                  className="rounded border border-white/15 bg-white/5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white/80"
                >
                  {method}
                </span>
              ),
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
