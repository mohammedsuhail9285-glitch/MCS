import { z } from "zod";
import { SHIPPING } from "../../config/constants";

export const deliveryMethods = ["standard", "express"] as const;
export type DeliveryMethod = (typeof deliveryMethods)[number];

export const deliveryMethodSchema = z.enum(deliveryMethods);

export function computeShipping(subtotal: number, method: DeliveryMethod = "standard") {
  if (method === "express") {
    return {
      method,
      label: "Express delivery",
      charge: SHIPPING.expressFee,
      estimatedDays: SHIPPING.expressDays,
    };
  }
  return {
    method,
    label: "Standard delivery",
    charge: subtotal >= SHIPPING.freeThreshold ? 0 : SHIPPING.standardFee,
    estimatedDays: SHIPPING.standardDays,
  };
}

export function deliveryDate(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}
