import type { Metadata } from "next";
import { Clock, Mail, MapPin, MessageSquare, Phone } from "lucide-react";
import { serverFetch } from "@/lib/server";
import type { StoreSettings } from "@/types";
import { ContactForm } from "@/components/forms/ContactForm";

export const metadata: Metadata = {
  title: "Contact us",
  description:
    "Talk to BUMSONTHESADDLE about bicycle fit, orders, servicing or anything else. We reply within one working day.",
  alternates: { canonical: "/contact" },
};

export const revalidate = 120;

export default async function ContactPage() {
  const raw = await serverFetch<Record<string, string>>("/store/public", 120);
  const settings = (raw ?? {}) as unknown as Partial<StoreSettings>;

  const details = [
    {
      icon: Mail,
      label: "Email",
      value: settings.supportEmail || "support@bumsonthesaddle.com",
      href: `mailto:${settings.supportEmail || "support@bumsonthesaddle.com"}`,
    },
    {
      icon: Phone,
      label: "Phone",
      value: settings.supportPhone || "+91 80 4123 4567",
      href: `tel:${(settings.supportPhone || "+918041234567").replace(/\s/g, "")}`,
    },
    {
      icon: MapPin,
      label: "Workshop",
      value: settings.address || "12th Main, HAL 2nd Stage, Indiranagar, Bengaluru 560008",
    },
    {
      icon: Clock,
      label: "Hours",
      value: "Mon–Sat, 10:00–19:00 IST",
    },
  ];

  return (
    <div className="container-x py-10 lg:py-16">
      <div className="max-w-2xl">
        <p className="eyebrow">We are here</p>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
          Talk to a rider, not a chatbot.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-500">
          Questions about sizing, gearing, servicing or an existing order? Send a note and a real
          member of the team will get back to you within one working day.
        </p>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-3">
          {details.map(({ icon: Icon, label, value, href }) => (
            <div key={label} className="flex gap-3 rounded-2xl border border-ink/10 bg-white p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-paper">
                <Icon className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-400">{label}</p>
                {href ? (
                  <a href={href} className="mt-0.5 block text-sm font-medium hover:underline">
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
              Sizing help, delivery timelines, returns and payment questions are answered on our FAQ
              page. For anything else, use the form.
            </p>
            <a href="/faq" className="mt-2 inline-block text-xs font-semibold underline">
              Read the FAQs
            </a>
          </div>

          <div className="relative overflow-hidden rounded-2xl bg-ink p-6 text-paper">
            <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-lime/20 blur-2xl" />
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-lime">Workshop & Fit Studio</p>
            <p className="mt-2 text-xs leading-relaxed text-paper/70">
              Need help with frame geometry, custom builds, or pre-ride servicing? Drop by our
              Bengaluru workshop or send us a message and our mechanics will get back to you.
            </p>
          </div>
        </div>

        <div className="rounded-3xl border border-ink/10 bg-white p-5 sm:p-7">
          <h2 className="font-display text-xl font-semibold">Send a message</h2>
          <p className="mb-5 mt-1 text-xs text-ink-400">Fields marked required help us reply faster.</p>
          <ContactForm />
        </div>
      </div>
    </div>
  );
}
