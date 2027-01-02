import { api } from "@/lib/api";
import type { Order } from "@/types";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

interface RazorpayOrderInfo {
  keyId: string;
  razorpayOrderId: string;
  amount: number;
  currency: string;
  orderNumber: string;
  name: string;
  description: string;
  prefill: { name: string; email: string; contact: string };
}

export function loadRazorpayScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load the payment gateway"));
    document.body.appendChild(script);
  });
}

const loadScript = loadRazorpayScript;

/**
 * Opens Razorpay Checkout for an existing pending order and verifies the
 * payment on the backend. The order is never marked paid client-side.
 */
export function payForOrder(
  order: Order,
  handlers: { onSuccess: () => void; onDismiss: () => void },
): Promise<void> {
  return new Promise((resolve, reject) => {
    (async () => {
      try {
        const info = await api<RazorpayOrderInfo>("/payments/razorpay/order", {
          method: "POST",
          body: JSON.stringify({ orderId: order.id }),
        });
        await loadScript();
        if (!window.Razorpay) throw new Error("Payment gateway unavailable");

        const razorpay = new window.Razorpay({
          key: info.keyId,
          amount: info.amount,
          currency: info.currency,
          name: info.name,
          description: info.description,
          order_id: info.razorpayOrderId,
          prefill: info.prefill,
          theme: { color: "#0B0F0E" },
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            try {
              await api("/payments/razorpay/verify", {
                method: "POST",
                body: JSON.stringify({
                  orderId: order.id,
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                }),
              });
              handlers.onSuccess();
              resolve();
            } catch (error) {
              reject(error);
            }
          },
          modal: {
            ondismiss: () => {
              handlers.onDismiss();
              resolve();
            },
          },
        });
        razorpay.open();
      } catch (error) {
        reject(error);
      }
    })();
  });
}
