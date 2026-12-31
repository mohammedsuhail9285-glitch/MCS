import { describe, expect, it } from "vitest";
import {
  CatalogItemSummary,
  computeBiomechanicalProfile,
  parseConciergeQuery,
  scoreCatalogForRideDna,
  synthesizeProductInsights,
} from "../../src/modules/ai/ai.engine";

const sampleCatalog: CatalogItemSummary[] = [
  {
    id: "p1",
    name: "Sahyadri Trail 29er",
    slug: "sahyadri-trail-29er",
    brand: "Cadence",
    categorySlug: "mountain-bikes",
    categoryName: "Mountain Bikes",
    price: 34999,
    material: "6061 Alloy",
    wheelSize: "29\"",
    gearCount: 21,
    brakeType: "Hydraulic Disc",
    suspensionType: "Front Suspension 100mm",
    weight: 13.8,
    rating: 4.8,
    reviewCount: 12,
    inStock: true,
    tags: ["trail", "hydraulic"],
    shortDescription: "Trail MTB for ghats",
    description: "Built for Western Ghats trails",
    variants: [
      { id: "v1-m", size: "M (17.5\")", color: "Olive", available: 4, price: 34999 },
      { id: "v1-l", size: "L (19\")", color: "Olive", available: 2, price: 34999 },
    ],
  },
  {
    id: "p2",
    name: "Monsoon Metro Hybrid",
    slug: "monsoon-metro-hybrid",
    brand: "Firefox",
    categorySlug: "hybrid-bikes",
    categoryName: "Hybrid Bikes",
    price: 26999,
    material: "Aluminum Alloy",
    wheelSize: "700c",
    gearCount: 24,
    brakeType: "Mechanical Disc",
    suspensionType: "Rigid",
    weight: 11.4,
    rating: 4.6,
    reviewCount: 8,
    inStock: true,
    tags: ["commute", "monsoon"],
    shortDescription: "Fast city commuter",
    description: "Puncture-ready city hybrid",
    variants: [{ id: "v2-m", size: "M (54cm)", color: "Matte Black", available: 5, price: 26999 }],
  },
];

describe("AI Ride DNA & Mechanic Engine", () => {
  it("computes biomechanical profile with saddle height and archetype", () => {
    const profile = computeBiomechanicalProfile({
      heightCm: 175,
      inseamCm: 80,
      terrain: "mountain-trail",
      posture: "balanced",
      weeklyKm: 70,
      budgetMax: 40000,
    });

    expect(profile.archetype).toBe("Ghats Trail Blazer");
    expect(profile.saddleHeightCm).toBe(70.6);
    expect(profile.targetCategorySlugs).toContain("mountain-bikes");
  });

  it("ranks mountain bikes above hybrids for mountain-trail Ride DNA", () => {
    const input = {
      heightCm: 175,
      inseamCm: 80,
      terrain: "mountain-trail" as const,
      posture: "balanced" as const,
      weeklyKm: 90,
      budgetMax: 40000,
    };
    const profile = computeBiomechanicalProfile(input);
    const ranked = scoreCatalogForRideDna(sampleCatalog, input, profile);

    expect(ranked[0].productId).toBe("p1");
    expect(ranked[0].recommendedVariantId).toBe("v1-m");
    expect(ranked[0].fitScore).toBeGreaterThan(ranked[1].fitScore);
  });

  it("parses natural-language budget, category, and height in feet/inches", () => {
    const intent = parseConciergeQuery("Best mountain bike under 40k for 5'9\" rider");
    expect(intent.categorySlugs).toContain("mountain-bikes");
    expect(intent.maxPrice).toBe(40000);
    expect(intent.heightCm).toBe(175);
    expect(intent.wantsSizing).toBe(false);
  });

  it("synthesizes Indian road readiness score and pros from specs and reviews", () => {
    const insights = synthesizeProductInsights(sampleCatalog[0], [
      "Super smooth on broken roads and great braking confidence in rain.",
    ]);
    expect(insights.indianRoadScore).toBeGreaterThanOrEqual(88);
    expect(insights.pros.length).toBeGreaterThan(0);
    expect(insights.reviewSentiment).toContain("1 verified review");
  });
});
