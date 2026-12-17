import Link from "next/link";
import { Activity, Facebook, Instagram, Mail, MapPin, Phone, Youtube } from "lucide-react";
import { NewsletterForm } from "@/components/forms/NewsletterForm";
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
  { label: "Nutrition", href: "/products?q=nutrition" },
  { label: "New Arrivals", href: "/products?newArrival=true" },
  { label: "Sale", href: "/products?onSale=true" },
];

const support = [
  { label: "Bike Service", href: "/services" },
  { label: "Bike Fit", href: "/bike-fit" },
  { label: "Contact Us", href: "/contact" },
  { label: "FAQs", href: "/faq" },
  { label: "Shipping Policy", href: "/policies/shipping" },
  { label: "Returns & Refunds", href: "/policies/returns" },
  { label: "Track Your Order", href: "/account/orders" },
  { label: "Compare Bicycles", href: "/compare" },
];

const company = [
  { label: "About Us", href: "/about" },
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
            <Link href={link.href} className="text-white/70 transition hover:text-white">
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
  const socials = [
    { href: settings?.instagram || "https://instagram.com", Icon: Instagram, label: "Instagram" },
    { href: settings?.facebook || "https://facebook.com", Icon: Facebook, label: "Facebook" },
    { href: settings?.youtube || "https://youtube.com", Icon: Youtube, label: "YouTube" },
    { href: "https://www.strava.com", Icon: Activity, label: "Strava" },
  ];

  return (
    <footer className="mt-16 bg-black text-white">
      <div className="border-b border-white/10">
        <div className="container-x flex flex-col items-center gap-6 py-12 text-center">
          <p className="text-3xl font-black uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl">
            Ride further. Ride better.
          </p>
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
        </div>
      </div>

      <div className="border-b border-white/10">
        <div className="container-x flex flex-col gap-5 py-8 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-black uppercase tracking-tight sm:text-2xl">Join the ride</h2>
            <p className="mt-1 text-sm text-white/60">
              New arrivals, restocks and ride stories — straight to your inbox.
            </p>
          </div>
          <NewsletterForm compact />
        </div>
      </div>

      <div className="container-x grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <span className="text-lg font-black uppercase tracking-tight">Bumsonthesaddle</span>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/60">
            Bicycles, spares and accessories for Indian cyclists — serving the community since
            2006. Packed by riders, for riders.
          </p>
          <div className="mt-4 space-y-2 text-sm text-white/70">
            <p className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ruby" />
              {settings?.address || "12th Main, HAL 2nd Stage, Indiranagar, Bengaluru 560008"}
            </p>
            <p className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0 text-ruby" />
              {settings?.supportPhone || "+91 80 4123 4567"}
            </p>
            <p className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 text-ruby" />
              {settings?.supportEmail || "support@bumsonthesaddle.com"}
            </p>
          </div>
        </div>

        <FooterColumn title="Shop" links={shop} className="lg:col-span-2" />
        <FooterColumn title="Gear" links={gear} className="lg:col-span-2" />
        <FooterColumn title="Support" links={support} className="lg:col-span-2" />
        <FooterColumn title="Company" links={company} className="lg:col-span-2" />
      </div>

      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-4 py-6 text-xs text-white/50 md:flex-row md:items-center md:justify-between">
          <p>© {year} BUMSONTHESADDLE. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 uppercase tracking-wider text-white/40">Secure payments</span>
            {["UPI", "Visa", "Mastercard", "RuPay", "Net Banking", "COD", "EMI"].map((method) => (
              <span
                key={method}
                className="rounded border border-white/15 px-2 py-1 text-[10px] font-semibold tracking-wide text-white/70"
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
