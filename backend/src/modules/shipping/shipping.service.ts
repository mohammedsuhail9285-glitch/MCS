import { z } from "zod";
import { SHIPPING } from "../../config/constants";

export const deliveryMethods = ["pickup", "local_pollachi", "standard", "express"] as const;
export type DeliveryMethod = (typeof deliveryMethods)[number];

export const deliveryMethodSchema = z.enum(deliveryMethods);

export function computeShipping(
  subtotal: number,
  method: DeliveryMethod = "standard",
  freeThreshold = SHIPPING.freeThreshold,
) {
  if (method === "pickup") {
    return {
      method,
      label: "Free Ready-to-Ride Pickup (Maharaja Cycle Stores, Pollachi)",
      charge: 0,
      estimatedDays: 1,
    };
  }
  if (method === "local_pollachi") {
    return {
      method,
      label: "Local Pollachi Ready-to-Ride Delivery",
      charge: subtotal >= freeThreshold ? 0 : 149,
      estimatedDays: 1,
    };
  }
  if (method === "express") {
    return {
      method,
      label: "Express Pan-India Courier (Semi-Assembled)",
      charge: SHIPPING.expressFee,
      estimatedDays: SHIPPING.expressDays,
    };
  }
  return {
    method,
    label: "Standard Pan-India Shipping",
    charge: subtotal >= freeThreshold ? 0 : SHIPPING.standardFee,
    estimatedDays: SHIPPING.standardDays,
  };
}

export function deliveryDate(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}
