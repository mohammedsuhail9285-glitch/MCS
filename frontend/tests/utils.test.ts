import { describe, expect, it } from "vitest";
import {
  formatINR,
  initials,
  orderStatusTone,
  percentage,
  slugToTitle,
  truncate,
} from "@/lib/utils";

describe("formatINR", () => {
  it("formats Indian rupees without decimals by default", () => {
    expect(formatINR(42999)).toBe("₹42,999");
    expect(formatINR(0)).toBe("₹0");
  });

  it("supports decimals when asked", () => {
    expect(formatINR(1234.5, { decimals: true })).toBe("₹1,234.50");
  });
});

describe("display helpers", () => {
  it("derives initials from a name", () => {
    expect(initials("Sample Customer")).toBe("SC");
    expect(initials("Aarav")).toBe("A");
  });

  it("converts slugs to titles", () => {
    expect(slugToTitle("mountain-bikes")).toBe("Mountain Bikes");
  });

  it("truncates long text", () => {
    expect(truncate("abcdefghij", 5)).toBe("abcde…");
    expect(truncate("short", 10)).toBe("short");
  });

  it("calculates percentages safely", () => {
    expect(percentage(25, 100)).toBe(25);
    expect(percentage(10, 0)).toBe(0);
  });

  it("returns a status tone class", () => {
    expect(orderStatusTone("DELIVERED")).toContain("emerald");
    expect(orderStatusTone("CANCELLED")).toContain("rose");
    expect(orderStatusTone("PENDING")).toContain("ink");
  });
});
