import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown, LifeBuoy } from "lucide-react";
import { STORE_CONFIG } from "@/config/store";

export const metadata: Metadata = {
  title: "FAQs",
  description: `Answers to common questions about buying, sizing, 5% GST invoicing, COD limits, ready-to-ride pickup, and warranty at ${STORE_CONFIG.storeName}.`,
  alternates: { canonical: "/faq" },
};

const groups = [
  {
    title: "Buying, Sizing & Showroom",
    items: [
      {
        q: "How do I choose the right frame size?",
        a: "Start with your height and riding style, use our interactive Bike Fit & Ride DNA tool, and check the size guide on each product page. You can also call or visit our Pollachi showroom for an in-person fit check.",
      },
      {
        q: "Can I test ride a bicycle before buying?",
        a: `Yes! Visit ${STORE_CONFIG.storeName} at ${STORE_CONFIG.addressLine}, ${STORE_CONFIG.city} (Mon–Sat ${STORE_CONFIG.openingHours.monSat}, Sun ${STORE_CONFIG.openingHours.sun}) for a test ride and sizing consultation.`,
      },
      {
        q: "What is the difference between Ready-to-Ride Pickup and Boxed Delivery?",
        a: "Free Ready-to-Ride Pickup in Pollachi gives you a 100% assembled, gear-indexed, and safety-checked bicycle. Pan-India courier deliveries ship 85% semi-assembled in a protective bike box with a final assembly checklist.",
      },
    ],
  },
  {
    title: "Payments, COD & 5% GST Invoicing",
    items: [
      {
        q: "Are prices inclusive of GST? What is the GST rate on bicycles?",
        a: "Yes, all storefront prices are MRP inclusive of GST. Bicycles (HSN 87120010), electric cycles (HSN 871160), and bicycle spare parts (HSN 8714) carry 5% GST. Intra-state Tamil Nadu orders show 2.5% CGST + 2.5% SGST, and inter-state orders show 5% IGST.",
      },
      {
        q: "Can I get a B2B GST Tax Invoice for Input Tax Credit?",
        a: "Yes. Enable the B2B GST Tax Invoice toggle at checkout and enter your Company Name and 15-digit GSTIN. You can print or save your GST Tax Invoice directly from your order details page.",
      },
      {
        q: "What is the Cash on Delivery (COD) limit?",
        a: "COD is available on shipped orders up to ₹10,000. For bicycles above ₹10,000, you can pay online (UPI, Cards, Net Banking, EMI), pay a 20% Booking Advance online, or choose Free Ready-to-Ride Pickup (Pay at Store) in Pollachi.",
      },
      {
        q: "Is No-Cost EMI available?",
        a: "Eligible bicycles display estimated monthly EMI on the product page, and Razorpay supports credit/debit card EMI, UPI, RuPay, Visa, Mastercard, and Net Banking once live gateway keys are enabled.",
      },
    ],
  },
  {
    title: "Shipping, Returns & Warranty",
    items: [
      {
        q: "How much does shipping cost?",
        a: "Ready-to-Ride Pickup at our Pollachi showroom is always free. Accessory orders above ₹1,499 ship free across India (below ₹1,499: ₹149 local Pollachi / ₹499 standard / ₹999 express).",
      },
      {
        q: "How does manufacturer warranty work?",
        a: "Every bicycle carries the official manufacturer frame/fork warranty. Keep your GST Tax Invoice from Maharaja Cycle Stores for warranty claims and bring your bike to our Pollachi workshop or an authorized service center.",
      },
      {
        q: "What is your return policy?",
        a: "Unused products in original packaging can be returned within 30 days of delivery. See our Returns & Refunds policy for full details.",
      },
    ],
  },
];

export default function FaqPage() {
  return (
    <div className="container-x py-10 lg:py-16">
      <div className="grid gap-10 lg:grid-cols-[280px_1fr]">
        <div>
          <p className="eyebrow">{STORE_CONFIG.storeName}</p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight">
            Frequently asked questions.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-500">
            Straight answers about buying, 5% GST invoicing, COD limits, Pollachi pickup, and
            warranty.
          </p>
          <div className="mt-5 rounded-2xl border border-ink/10 bg-white p-4">
            <div className="flex items-center gap-2">
              <LifeBuoy className="h-4 w-4" />
              <p className="text-sm font-semibold">Need a human?</p>
            </div>
            <p className="mt-1 text-xs text-ink-500">
              Call {STORE_CONFIG.phone} or send us a message.
            </p>
            <Link href="/contact" className="mt-3 inline-block text-xs font-semibold underline">
              Contact the shop
            </Link>
          </div>
        </div>

        <div className="space-y-8">
          {groups.map((group) => (
            <section key={group.title}>
              <h2 className="text-[11px] font-bold uppercase tracking-[0.2em] text-ink-400">
                {group.title}
              </h2>
              <div className="mt-3 divide-y divide-ink/10 rounded-3xl border border-ink/10 bg-white">
                {group.items.map((item) => (
                  <details key={item.q} className="group p-5 [&_summary::-webkit-details-marker]:hidden">
                    <summary className="flex cursor-pointer items-center justify-between gap-4 text-sm font-semibold">
                      {item.q}
                      <ChevronDown className="h-4 w-4 shrink-0 text-ink-400 transition group-open:rotate-180" />
                    </summary>
                    <p className="mt-3 text-sm leading-relaxed text-ink-500">{item.a}</p>
                  </details>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
