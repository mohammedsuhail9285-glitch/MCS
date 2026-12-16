export interface Policy {
  slug: string;
  title: string;
  summary: string;
  updated: string;
  sections: { heading: string; body: string[] }[];
}

const disclaimer =
  "This is placeholder policy text for a demonstration store. It is not legal advice and must be reviewed and adapted by the shop owner before any real transactions.";

export const policies: Policy[] = [
  {
    slug: "privacy",
    title: "Privacy Policy",
    summary: "What we collect, why we collect it, and the choices you have.",
    updated: "1 December 2026",
    sections: [
      {
        heading: "Overview",
        body: [
          disclaimer,
          "BUMSONTHESADDLE collects only the information needed to run an online bicycle shop: account details, delivery addresses, order history and payment status references. We do not store card numbers or payment credentials.",
        ],
      },
      {
        heading: "Information we collect",
        body: [
          "Account information: name, email address, phone number and a hashed password.",
          "Order information: products purchased, delivery addresses, order status, and payment provider references.",
          "Usage information: basic server logs (IP address, browser, requested pages) used for security, fraud prevention and debugging.",
          "Marketing preferences: newsletter subscription status, which you can change at any time.",
        ],
      },
      {
        heading: "How we use information",
        body: [
          "To create and secure your account, process orders, arrange delivery, handle returns and provide customer support.",
          "To send transactional emails such as order confirmations and password reset links.",
          "To detect abuse and protect the store, including rate limiting and audit logging of administrative actions.",
          "To send marketing emails only where you have opted in.",
        ],
      },
      {
        heading: "Sharing",
        body: [
          "We share data with service providers strictly as needed: Razorpay for payments, Cloudinary for image storage, an email provider for transactional email, and a shipping provider if configured.",
          "We do not sell personal information. We may disclose information where required by law.",
        ],
      },
      {
        heading: "Your rights",
        body: [
          "You can access and update your profile and addresses from your account, and request deletion by contacting support.",
          "Password reset and account deletion requests are subject to identity verification.",
          "You can unsubscribe from marketing at any time while continuing to receive transactional emails.",
        ],
      },
      {
        heading: "Security",
        body: [
          "Passwords are hashed with bcrypt. Authentication uses short-lived access tokens in HTTP-only cookies with rotating refresh tokens. Payment signatures and webhooks are verified on the server.",
        ],
      },
    ],
  },
  {
    slug: "terms",
    title: "Terms & Conditions",
    summary: "The rules that apply when you use this store and place an order.",
    updated: "1 December 2026",
    sections: [
      {
        heading: "Using this store",
        body: [
          disclaimer,
          "By creating an account or placing an order you agree to these terms. You must provide accurate information and keep your account credentials secure.",
          "You may not use the store for unlawful purposes, attempt to interfere with its operation, or scrape data at a scale that affects availability.",
        ],
      },
      {
        heading: "Products and pricing",
        body: [
          "Product descriptions, specifications and images are provided in good faith. Sample data on this demo is clearly identified as development data.",
          "Prices are shown in Indian Rupees and are inclusive of applicable taxes unless stated otherwise. Shipping is calculated at checkout.",
          "We may correct pricing or availability errors before dispatch. If a correction affects your order, we will contact you and offer a cancellation or alternative.",
        ],
      },
      {
        heading: "Orders and payment",
        body: [
          "An order is an offer to purchase. It is accepted when we confirm it, which may follow payment authorisation and stock verification.",
          "Online payments are processed by Razorpay. Orders are marked paid only after server-side verification of the provider signature or webhook.",
          "Cash on Delivery orders are payable in full at delivery. Failure to pay may result in cancellation.",
        ],
      },
      {
        heading: "Liability",
        body: [
          "Bicycles must be used, assembled and maintained in accordance with the manufacturer's instructions. Improper assembly, modification or use may void warranties and create safety risks.",
          "To the extent permitted by law, our liability is limited to the value of the affected order.",
        ],
      },
      {
        heading: "Governing law",
        body: [
          "These placeholder terms are intended to be governed by the laws of India, with jurisdiction in the shop's registered city once real business details are supplied.",
        ],
      },
    ],
  },
  {
    slug: "shipping",
    title: "Shipping Policy",
    summary: "Charges, timelines and what to expect when your bicycle arrives.",
    updated: "1 December 2026",
    sections: [
      {
        heading: "Charges",
        body: [
          "Standard delivery is free on orders above ₹1,499. Below that threshold, standard delivery is ₹499.",
          "Express delivery is available for ₹999. Final charges are always recalculated by the server at checkout and shown before payment.",
        ],
      },
      {
        heading: "Timelines",
        body: [
          "Sample estimates: 4–6 working days for standard delivery and 1–2 working days for express, after dispatch. Dispatch usually occurs within 1–2 working days.",
          "Estimates are not guarantees. Weather, courier capacity and remote locations can affect delivery.",
        ],
      },
      {
        heading: "Dispatch and tracking",
        body: [
          "When an order ships, its status changes to Shipped and tracking details (carrier and tracking number) appear in your account.",
          "If tracking does not update for several working days, contact support with your order number.",
        ],
      },
      {
        heading: "Receiving your bicycle",
        body: [
          "Please inspect the packaging on arrival. Report visible damage to the delivery partner and to us within 48 hours, with photographs where possible.",
          "Most bicycles arrive largely assembled; final handlebar, pedal and wheel checks should be completed according to the supplied instructions or by a qualified mechanic.",
        ],
      },
      {
        heading: "Undeliverable orders",
        body: [
          "If an order is returned as undeliverable after reasonable attempts, we will contact you to arrange redelivery or cancellation. Repeated failed deliveries may incur return shipping charges.",
        ],
      },
    ],
  },
  {
    slug: "returns",
    title: "Returns & Refunds",
    summary: "How to return a bicycle and how refunds are processed.",
    updated: "1 December 2026",
    sections: [
      {
        heading: "Return window",
        body: [
          "Unused bicycles in their original packaging may be returned within 30 days of delivery.",
          "Bicycles that have been assembled, ridden, modified or damaged are not eligible for change-of-mind returns, unless they are faulty.",
        ],
      },
      {
        heading: "Faulty products",
        body: [
          "If a bicycle arrives damaged or develops a manufacturing fault, contact us with photographs and your order number. We will arrange inspection, repair, replacement or refund as appropriate.",
          "Wear-and-tear items such as brake pads, tyres and cables are not covered unless faulty from new.",
        ],
      },
      {
        heading: "Starting a return",
        body: [
          "Contact support from the Contact page with your order number and reason for return. We will confirm eligibility and provide return instructions.",
          "Return shipping may be arranged by us or by you depending on the reason for return. Refunds are issued after the bicycle is received and inspected.",
        ],
      },
      {
        heading: "Refund method and timing",
        body: [
          "Online payments are refunded to the original payment method through Razorpay where configured. Cash on Delivery orders are refunded manually.",
          "Bank processing times vary. An order is marked refunded only after the refund has actually been processed by the provider or shop.",
        ],
      },
      {
        heading: "Cancellations",
        body: [
          "Orders can be cancelled from your account before dispatch. If an online payment has already been captured, cancellation triggers a refund through the payment provider where available.",
        ],
      },
    ],
  },
];

export function getPolicy(slug: string) {
  return policies.find((policy) => policy.slug === slug);
}
