import type { Metadata } from "next";
import { Clock, Mail, MapPin, MessageCircle, MessageSquare, Phone } from "lucide-react";
import { serverFetch } from "@/lib/server";
import { getTelHref, getWhatsAppHref, STORE_CONFIG } from "@/config/store";
import type { StoreSettings } from "@/types";
import { ContactForm } from "@/components/forms/ContactForm";

export const metadata: Metadata = {
  title: "Contact us",
  description: `Talk to ${STORE_CONFIG.storeName} in ${STORE_CONFIG.city} about bicycle fit, orders, servicing or spares. Call ${STORE_CONFIG.phone}.`,
  alternates: { canonical: "/contact" },
};

export const revalidate = 120;

export default async function ContactPage() {
  const raw = await serverFetch<Record<string, string>>("/store/public", 120);
  const settings = (raw ?? {}) as unknown as Partial<StoreSettings>;
  const supportEmail = settings.supportEmail?.trim() || STORE_CONFIG.email;
  const supportPhone = settings.supportPhone?.trim() || STORE_CONFIG.phone;
  const whatsappHref = getWhatsAppHref(`Hi ${STORE_CONFIG.storeName}, I have a question.`);

  const details: { icon: typeof Phone; label: string; value: string; href?: string; external?: boolean }[] = [
    {
      icon: Phone,
      label: "Phone",
      value: `${supportPhone} (${STORE_CONFIG.phoneDisplay})`,
      href: getTelHref(),
    },
    ...(supportEmail
      ? [
          {
            icon: Mail,
            label: "Email",
            value: supportEmail,
            href: `mailto:${supportEmail}`,
          },
        ]
      : []),
    ...(whatsappHref
      ? [
          {
            icon: MessageCircle,
            label: "WhatsApp",
            value: "Chat on WhatsApp",
            href: whatsappHref,
            external: true,
          },
        ]
      : []),
    {
      icon: MapPin,
      label: "Store & Workshop",
      value: `${settings.address?.trim() || STORE_CONFIG.addressLine}, ${STORE_CONFIG.city}, ${STORE_CONFIG.state} ${STORE_CONFIG.pincode}`,
      href: STORE_CONFIG.mapsDirectionsUrl,
      external: true,
    },
    {
      icon: Clock,
      label: "Opening Hours",
      value: `Mon–Sat: ${STORE_CONFIG.openingHours.monSat} · Sun: ${STORE_CONFIG.openingHours.sun}`,
    },
  ];

  return (
    <div className="container-x py-10 lg:py-16">
      <div className="max-w-2xl">
        <p className="eyebrow">{STORE_CONFIG.storeName} · {STORE_CONFIG.city}</p>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
          Talk to a rider, not a chatbot.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-500">
          Questions about sizing, gearing, servicing, GST invoices or an existing order? Visit our{" "}
          {STORE_CONFIG.city} showroom or send a note — our team will reply promptly.
        </p>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-3">
          {details.map(({ icon: Icon, label, value, href, external }) => (
            <div key={label} className="flex gap-3 rounded-2xl border border-ink/10 bg-white p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-paper">
                <Icon className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-400">
                  {label}
                </p>
                {href ? (
                  <a
                    href={href}
                    target={external ? "_blank" : undefined}
                    rel={external ? "noopener noreferrer" : undefined}
                    className="mt-0.5 block text-sm font-medium hover:underline"
                  >
                    {value}
                  </a>
                ) : (
                  <p className="mt-0.5 text-sm font-medium">{value}</p>
                )}
              </div>
            </div>
          ))}

          <div className="rounded-2xl border border-ink/10 bg-white p-5">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <MessageSquare className="h-4 w-4" /> Common questions
            </p>
            <p className="mt-2 text-xs leading-relaxed text-ink-500">
              Sizing help, 5% GST invoicing, COD limits, ready-to-ride pickup and warranty
              questions are answered on our FAQ page.
            </p>
            <a href="/faq" className="mt-2 inline-block text-xs font-semibold underline">
              Read the FAQs
            </a>
          </div>

          <div className="relative overflow-hidden rounded-2xl bg-ink p-6 text-paper">
            <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-lime/20 blur-2xl" />
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-lime">
              Workshop &amp; Showroom · Est. {STORE_CONFIG.establishedYear}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-paper/70">
              Need help with frame geometry, custom builds, or pre-ride servicing? Drop by{" "}
              {STORE_CONFIG.plusCode} or book a workshop slot online.
            </p>
          </div>
        </div>

        <div className="rounded-3xl border border-ink/10 bg-white p-5 sm:p-7">
          <h2 className="font-display text-xl font-semibold">Send a message</h2>
          <p className="mb-5 mt-1 text-xs text-ink-400">
            Fields marked required help us reply faster.
          </p>
          <ContactForm />
        </div>
      </div>
    </div>
  );
}
