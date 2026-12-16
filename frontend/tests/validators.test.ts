import { describe, expect, it } from "vitest";
import {
  addressSchema,
  loginSchema,
  registerSchema,
  reviewSchema,
} from "@/lib/validators";

describe("login validation", () => {
  it("accepts valid credentials", () => {
    expect(loginSchema.safeParse({ email: "demo@cadencecycles.dev", password: "x" }).success).toBe(true);
  });

  it("rejects an invalid email", () => {
    const result = loginSchema.safeParse({ email: "not-an-email", password: "x" });
    expect(result.success).toBe(false);
  });
});

describe("registration validation", () => {
  const base = {
    name: "Test Rider",
    email: "rider@example.com",
    phone: "+91 99999 00000",
    password: "Ride12345",
    confirmPassword: "Ride12345",
  };

  it("accepts a complete registration", () => {
    expect(registerSchema.safeParse(base).success).toBe(true);
  });

  it("requires matching passwords", () => {
    const result = registerSchema.safeParse({ ...base, confirmPassword: "Different1" });
    expect(result.success).toBe(false);
  });

  it("requires a letter and a number in the password", () => {
    expect(registerSchema.safeParse({ ...base, password: "onlyletters", confirmPassword: "onlyletters" }).success).toBe(false);
  });
});

describe("address validation", () => {
  const valid = {
    fullName: "Test Rider",
    phone: "+91 99999 00000",
    addressLine1: "12 Test Lane",
    city: "Pune",
    state: "Maharashtra",
    postalCode: "411001",
    country: "India",
  };

  it("accepts a valid address", () => {
    expect(addressSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects an invalid postal code", () => {
    expect(addressSchema.safeParse({ ...valid, postalCode: "abc" }).success).toBe(false);
  });
});

describe("review validation", () => {
  it("rejects a too-short comment", () => {
    expect(reviewSchema.safeParse({ rating: 5, comment: "short" }).success).toBe(false);
  });

  it("accepts a complete review", () => {
    expect(
      reviewSchema.safeParse({ rating: 5, title: "Great", comment: "This bicycle rides beautifully." }).success,
    ).toBe(true);
  });
});
