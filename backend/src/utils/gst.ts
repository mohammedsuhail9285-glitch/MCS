import { roundMoney } from "./money";

export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export function isValidGstin(gstin: string): boolean {
  return GSTIN_REGEX.test(gstin.trim().toUpperCase());
}

export function isIntraStateOrder(state?: string | null, deliveryMethod?: string): boolean {
  if (deliveryMethod === "pickup" || deliveryMethod === "local_pollachi") {
    return true;
  }
  const normalized = (state || "").trim().toLowerCase();
  return (
    normalized === "tamil nadu" ||
    normalized === "tamilnadu" ||
    normalized === "tn" ||
    normalized === "33"
  );
}

export interface LineGstBreakdown {
  taxableValue: number;
  gstAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
}

/**
 * Compute GST breakdown from an MRP (GST-inclusive) line total.
 */
export function computeLineGst(
  inclusiveTotalAfterDiscount: number,
  gstRatePercent: number,
  intraState: boolean,
): LineGstBreakdown {
  const safeTotal = Math.max(0, inclusiveTotalAfterDiscount);
  const rate = Math.max(0, gstRatePercent);
  const taxableValue = rate === 0 ? roundMoney(safeTotal) : roundMoney(safeTotal / (1 + rate / 100));
  const gstAmount = roundMoney(safeTotal - taxableValue);

  if (intraState) {
    const cgstAmount = roundMoney(gstAmount / 2);
    const sgstAmount = roundMoney(gstAmount - cgstAmount);
    return {
      taxableValue,
      gstAmount,
      cgstAmount,
      sgstAmount,
      igstAmount: 0,
    };
  }

  return {
    taxableValue,
    gstAmount,
    cgstAmount: 0,
    sgstAmount: 0,
    igstAmount: gstAmount,
  };
}
