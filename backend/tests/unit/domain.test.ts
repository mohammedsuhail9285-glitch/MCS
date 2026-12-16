import crypto from "crypto";
import { describe, expect, it } from "vitest";
import { computeShipping, deliveryDate } from "../../src/modules/shipping/shipping.service";
import { slugify, uniqueSlug } from "../../src/utils/slug";
import { generateOrderNumber } from "../../src/utils/orderNumber";
import {
  verifyPaymentSignature,
  verifyWebhookSignature,
} from "../../src/integrations/razorpay/razorpay.service";
import { formatINR, roundMoney, toNumber } from "../../src/utils/money";

describe("slugify", () => {
  it("creates clean URL slugs", () => {
    expect(slugify("Ridgefire 29 Trail!")).toBe("ridgefire-29-trail");
    expect(slugify("  Kids' Bike — 20\" ")).toBe("kids-bike-20");
  });

  it("increments a slug when it already exists", async () => {
    const taken = new Set(["mountain-bike", "mountain-bike-1"]);
    const result = await uniqueSlug("Mountain Bike", async (candidate) => taken.has(candidate));
    expect(result).toBe("mountain-bike-2");
  });
});

describe("money helpers", () => {
  it("rounds to two decimals and converts decimals", () => {
    expect(roundMoney(10.005)).toBe(10.01);
    expect(toNumber(null)).toBe(0);
    expect(formatINR(42999)).toContain("42,999");
  });
});

describe("shipping rules", () => {
  it("gives free standard shipping over the threshold", () => {
    const quote = computeShipping(5000, "standard");
    expect(quote.charge).toBe(0);
    expect(quote.estimatedDays).toBe(5);
  });

  it("charges standard shipping below the threshold", () => {
    expect(computeShipping(1000, "standard").charge).toBe(499);
  });

  it("always charges express shipping", () => {
    expect(computeShipping(90000, "express").charge).toBe(999);
  });

  it("returns a future delivery date", () => {
    expect(deliveryDate(3).getTime()).toBeGreaterThan(Date.now());
  });
});

describe("order numbers", () => {
  it("uses the CAD prefix and a date", () => {
    const number = generateOrderNumber();
    expect(number).toMatch(/^CAD-\d{6}-[A-Z0-9]{6}$/);
  });
});

describe("Razorpay signature verification", () => {
  const secret = process.env.RAZORPAY_KEY_SECRET!;

  it("accepts a correct payment signature", () => {
    const orderId = "order_test_123";
    const paymentId = "pay_test_456";
    const signature = crypto
      .createHmac("sha256", secret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");
    expect(
      verifyPaymentSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        signature,
      }),
    ).toBe(true);
  });

  it("rejects a tampered payment signature", () => {
    expect(
      verifyPaymentSignature({
        razorpayOrderId: "order_test_123",
        razorpayPaymentId: "pay_test_456",
        signature: "deadbeef",
      }),
    ).toBe(false);
  });

  it("verifies webhook signatures over the raw body", () => {
    const body = Buffer.from(JSON.stringify({ event: "payment.captured" }));
    const signature = crypto
      .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET!)
      .update(body)
      .digest("hex");
    expect(verifyWebhookSignature(body, signature)).toBe(true);
    expect(verifyWebhookSignature(Buffer.from("tampered"), signature)).toBe(false);
  });
});
