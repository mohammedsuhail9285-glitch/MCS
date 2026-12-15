import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown, LifeBuoy } from "lucide-react";

export const metadata: Metadata = {
  title: "FAQs",
  description:
    "Answers to common questions about buying, sizing, delivery, returns and payments at BUMSONTHESADDLE.",
  alternates: { canonical: "/faq" },
};

const groups = [
  {
    title: "Buying & sizing",
    items: [
      {
        q: "How do I choose the right frame size?",
        a: "Start with your height and riding style, then check the size guide on each product page. If you are between sizes, smaller is usually more playful and larger is more stable. Message us with your height and inseam and we will help you decide.",
      },
      {
        q: "Can I test ride a bicycle before buying?",
        a: "This demo store does not have a physical location. A real shop should offer test rides by appointment — the site is structured so the owner can add workshop details in Admin → Settings.",
      },
      {
        q: "Are the bicycles assembled before delivery?",
        a: "Every order is described as workshop-assembled and safety-checked in this demo. In a real deployment, the shop would confirm the final assembly and handover process.",
      },
      {
        q: "Do you sell accessories?",
        a: "Bumsonthesaddle is a bicycle-only store. We intentionally do not list unrelated categories. Some bicycles include practical fittings such as mudguards, racks or lights, described on the product page.",
      },
    ],
  },
  {
    title: "Delivery",
    items: [
      {
        q: "How much does delivery cost?",
        a: "Standard delivery is free on orders above ₹1,499; below that it is ₹499. Express delivery is ₹999. These are configurable sample rules and are recalculated on the server at checkout.",
      },
      {
        q: "How long will my order take?",
        a: "Sample estimates are 4–6 working days for standard delivery and 1–2 working days for express. The estimate shown at checkout is not a guarantee until the shop confirms dispatch.",
      },
      {
        q: "Can I track my order?",
        a: "Yes. Sign in and open Account → Orders. Each order shows a status timeline, and tracking details appear once the shop marks it as shipped.",
      },
    ],
  },
  {
    title: "Returns & refunds",
    items: [
      {
        q: "What is your return policy?",
        a: "Unused bicycles in original packaging can be returned within 30 days of delivery. Assembled or ridden bicycles are not eligible unless faulty. See the Returns & Refunds policy for the full placeholder terms.",
      },
      {
        q: "How do refunds work?",
        a: "Paid online orders are refunded to the original payment method through Razorpay where configured. Cash on Delivery orders are refunded manually by the shop. Refunds are only recorded after they are actually processed.",
      },
      {
        q: "Can I cancel an order?",
        a: "Orders can be cancelled from Account → Orders while the status is Pending, Confirmed or Processing. Once shipped, please contact support for a return instead.",
      },
    ],
  },
  {
    title: "Payments",
    items: [
      {
        q: "Which payment methods do you accept?",
        a: "Cash on Delivery is always available. Online UPI, card and netbanking payments run through Razorpay once test or live keys are configured by the shop owner. The site never marks an order paid without server-side signature verification.",
      },
      {
        q: "Is my payment information stored?",
        a: "No card details are stored by this application. Payments are handled by Razorpay's hosted checkout. We store only provider references and payment status.",
      },
      {
        q: "Can I use a coupon?",
        a: "Yes. Enter a valid coupon at checkout. Discounts are validated again on the server when the order is created. Sample codes WELCOME10 and RIDE1500 are included in development data.",
      },
    ],
  },
];

export default function FaqPage() {
  return (
    <div className="container-x py-10 lg:py-16">
      <div className="grid gap-10 lg:grid-cols-[280px_1fr]">
        <div>
          <p className="eyebrow">Support</p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight">Frequently asked questions.</h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-500">
            Straight answers about buying, delivery, returns and payments. Still stuck? We are one
            message away.
          </p>
          <div className="mt-5 rounded-2xl border border-ink/10 bg-white p-4">
            <div className="flex items-center gap-2">
              <LifeBuoy className="h-4 w-4" />
              <p className="text-sm font-semibold">Need a human?</p>
            </div>
            <p className="mt-1 text-xs text-ink-500">Send us a note and we will reply within one working day.</p>
            <Link href="/contact" className="mt-3 inline-block text-xs font-semibold underline">
              Contact the shop
            </Link>
          </div>
        </div>

        <div className="space-y-8">
          {groups.map((group) => (
            <section key={group.title}>
              <h2 className="text-[11px] font-bold uppercase tracking-[0.2em] text-ink-400">{group.title}</h2>
              <div className="mt-3 divide-y divide-ink/10 rounded-3xl border border-ink/10 bg-white">
                {group.items.map((item) => (
                  <details key={item.q} className="group p-5 [&_summary::-webkit-details-marker]:hidden">
                    <summary className="flex cursor-pointer items-center justify-between gap-4 text-sm font-semibold">
                      {item.q}
                      <ChevronDown className="h-4 w-4 shrink-0 text-ink-400 transition group-open:rotate-180" />
                    </summary>
                    <p className="mt-2 text-sm leading-relaxed text-ink-500">{item.a}</p>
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
