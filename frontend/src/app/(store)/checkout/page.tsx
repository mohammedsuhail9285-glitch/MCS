import type { Metadata } from "next";
import CheckoutFlow from "@/components/checkout/CheckoutFlow";
import { STORE_CONFIG } from "@/config/store";

export const metadata: Metadata = {
  title: "Checkout",
  description: `Complete your ${STORE_CONFIG.storeName} order securely.`,
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return <CheckoutFlow />;
}
