import { STORE_CONFIG } from "@/config/store";

export interface Policy {
  slug: string;
  title: string;
  summary: string;
  updated: string;
  sections: { heading: string; body: string[] }[];
}

export const policies: Policy[] = [
  {
    slug: "privacy",
    title: "Privacy Policy",
    summary: "What we collect, why we collect it, and the choices you have.",
    updated: "December 2026",
    sections: [
      {
        heading: "Overview",
        body: [
          `${STORE_CONFIG.storeName} (${STORE_CONFIG.city}, ${STORE_CONFIG.state}) collects only the information needed to run our store: account details, delivery addresses, order history, GST billing details, and payment status references. We never store card numbers or UPI PINs.`,
        ],
      },
      {
        heading: "Information we collect",
        body: [
          "Account information: name, email address, phone number, and a bcrypt-hashed password.",
          "Order & GST information: products purchased, delivery addresses, optional B2B GSTIN/company name, order status, and payment provider references.",
          "Usage information: basic server logs used for security, rate limiting, fraud prevention, and debugging.",
        ],
      },
      {
        heading: "Sharing & Security",
        body: [
          "We share data strictly as needed with Razorpay (payments), Cloudinary (if configured for media), and courier partners for order fulfillment. We never sell personal information.",
          "Authentication uses short-lived HTTP-only cookies with rotating refresh tokens. Payment signatures and webhooks are verified exclusively on the server.",
        ],
      },
      {
        heading: "Grievance & Contact",
        body: [
          `For privacy or data requests, contact ${STORE_CONFIG.storeName}, ${STORE_CONFIG.addressLine}, ${STORE_CONFIG.city} ${STORE_CONFIG.pincode}, or call ${STORE_CONFIG.phone}.`,
        ],
      },
    ],
  },
  {
    slug: "terms",
    title: "Terms & Conditions",
    summary: "The rules that apply when you use this store and place an order.",
    updated: "December 2026",
    sections: [
      {
        heading: "Using this store",
        body: [
          `By creating an account or placing an order with ${STORE_CONFIG.storeName}, you agree to provide accurate delivery and contact information and keep your account credentials secure.`,
        ],
      },
      {
        heading: "Products, MRP & GST",
        body: [
          "All storefront prices are shown in Indian Rupees (₹ INR) as MRP inclusive of applicable GST (5% GST on bicycles HSN 87120010, electric cycles HSN 871160, and bicycle spare parts HSN 8714).",
          "A sequential GST Tax Invoice is generated for every order. Businesses may enter their 15-digit GSTIN at checkout for Input Tax Credit.",
        ],
      },
      {
        heading: "Orders, COD & Payment",
        body: [
          "Cash on Delivery is available on shipped orders up to ₹10,000. Orders above ₹10,000 require online payment, a 20% Booking Advance, or Free Ready-to-Ride Pickup (Pay at Store) in Pollachi.",
          "Online payments are processed by Razorpay and marked paid only after server-side signature or webhook verification.",
        ],
      },
      {
        heading: "Governing law",
        body: [
          `These terms are governed by the laws of India, with jurisdiction in Pollachi / Coimbatore, ${STORE_CONFIG.state}.`,
        ],
      },
    ],
  },
  {
    slug: "shipping",
    title: "Shipping & Semi-Assembled Delivery",
    summary: "Ready-to-ride pickup in Pollachi, local delivery, and pan-India boxed shipping.",
    updated: "December 2026",
    sections: [
      {
        heading: "1. Free Ready-to-Ride Pickup (Pollachi)",
        body: [
          `Select Free Ready-to-Ride Pickup at checkout to collect your bicycle fully assembled, tuned, and safety-checked from ${STORE_CONFIG.storeName}, ${STORE_CONFIG.addressLine}, ${STORE_CONFIG.city}.`,
        ],
      },
      {
        heading: "2. Local Pollachi & Pan-India Shipping Charges",
        body: [
          "Accessory orders above ₹1,499 ship free across India. Below ₹1,499, standard shipping is ₹499 (₹149 for local Pollachi delivery) and Express courier is ₹999.",
        ],
      },
      {
        heading: "3. Semi-Assembled Boxed Bicycles",
        body: [
          "Full bicycles shipped outside Pollachi are dispatched 85% semi-assembled in a reinforced protective bike box. Final assembly requires fitting the front wheel, handlebar, seatpost, and pedals (assembly checklist included; we recommend a quick torque check by a mechanic).",
        ],
      },
      {
        heading: "4. Inspection on Arrival",
        body: [
          `Please inspect the carton upon delivery and report any transit damage within 48 hours with photos by calling ${STORE_CONFIG.phone} or via our Contact page.`,
        ],
      },
    ],
  },
  {
    slug: "returns",
    title: "Returns & Refunds",
    summary: "How to return an item and how refunds are processed.",
    updated: "December 2026",
    sections: [
      {
        heading: "Return window",
        body: [
          "Unused products in original, undamaged packaging may be returned within 30 days of delivery. Assembled, ridden, or modified bicycles are not eligible for change-of-mind returns unless faulty.",
        ],
      },
      {
        heading: "Faulty or damaged products",
        body: [
          `If a product arrives damaged or has a manufacturing defect, contact ${STORE_CONFIG.storeName} (${STORE_CONFIG.phone}) with your order number and photos for inspection, repair, replacement, or refund.`,
        ],
      },
      {
        heading: "Refund method and timing",
        body: [
          "Online Razorpay payments are refunded to the original payment method. Cash on Delivery / Pay-at-Store orders are refunded via bank transfer or store credit after inspection.",
        ],
      },
    ],
  },
  {
    slug: "warranty",
    title: "Warranty & Grievance Policy",
    summary: "Manufacturer warranty coverage and customer grievance redressal.",
    updated: "December 2026",
    sections: [
      {
        heading: "Manufacturer Warranty",
        body: [
          "All bicycles sold by Maharaja Cycle Stores carry the official manufacturer warranty on frames and forks against manufacturing defects (subject to proper assembly and periodic workshop maintenance). Consumables such as tyres, tubes, brake pads, cables, and chains are excluded from warranty unless faulty out of the box.",
        ],
      },
      {
        heading: "Grievance Officer & Support",
        body: [
          `Store: ${STORE_CONFIG.storeName}`,
          `Address: ${STORE_CONFIG.addressLine}, ${STORE_CONFIG.city}, ${STORE_CONFIG.state} ${STORE_CONFIG.pincode}`,
          `Phone: ${STORE_CONFIG.phone} (${STORE_CONFIG.openingHours.monSat} Mon–Sat · ${STORE_CONFIG.openingHours.sun} Sun)`,
        ],
      },
    ],
  },
];

export function getPolicy(slug: string) {
  return policies.find((policy) => policy.slug === slug);
}
