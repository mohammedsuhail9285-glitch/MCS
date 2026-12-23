export type RideTerrain = "city-monsoon" | "tarmac-endurance" | "mountain-trail" | "weekend-fitness" | "electric-commute";
export type RidePosture = "aero" | "balanced" | "upright";

export interface RideDnaInput {
  heightCm: number;
  inseamCm?: number;
  terrain: RideTerrain;
  posture: RidePosture;
  weeklyKm: number;
  budgetMax: number;
  riderGoal?: string;
}

export interface BiomechanicalProfile {
  archetype: string;
  archetypeTagline: string;
  frameSizeLabel: string;
  recommendedSizeTokens: string[];
  saddleHeightCm: number;
  cockpitReachNote: string;
  recommendedTyreProfile: string;
  recommendedBrakes: string;
  targetCategorySlugs: string[];
}

export interface CatalogItemSummary {
  id: string;
  name: string;
  slug: string;
  brand: string;
  categorySlug: string;
  categoryName: string;
  price: number;
  material: string | null;
  wheelSize: string | null;
  gearCount: number | null;
  brakeType: string | null;
  suspensionType: string | null;
  weight: number | null;
  rating: number;
  reviewCount: number;
  inStock: boolean;
  tags: string[];
  shortDescription: string | null;
  description: string;
  variants: { id: string; size: string; color: string; available: number; price: number }[];
}

export interface ScoredBikeMatch {
  productId: string;
  fitScore: number;
  recommendedVariantId: string | null;
  recommendedSize: string | null;
  reasons: string[];
}

const ARCHETYPE_MAP: Record<RideTerrain, { archetype: string; tagline: string; categories: string[]; tyre: string; brakes: string }> = {
  "city-monsoon": {
    archetype: "Monsoon Urban Navigator",
    tagline: "Built for unpredictable Indian tarmac, waterlogged crossings, and quick traffic agility.",
    categories: ["hybrid-bikes", "city-bikes"],
    tyre: "35–42mm puncture-resistant semi-slick tyres",
    brakes: "Disc brakes (mechanical or hydraulic) for wet-weather stopping power",
  },
  "tarmac-endurance": {
    archetype: "Dawn Peloton Chaser",
    tagline: "Tuned for fast highway tarmac, weekend century rides, and crisp cadence efficiency.",
    categories: ["road-bikes", "hybrid-bikes"],
    tyre: "28–32mm fast-rolling road or endurance tyres",
    brakes: "Hydraulic disc or dual-pivot caliper brakes",
  },
  "mountain-trail": {
    archetype: "Ghats Trail Blazer",
    tagline: "Engineered for steep climbs, loose gravel, and technical singletrack descents.",
    categories: ["mountain-bikes"],
    tyre: "2.1–2.35\" knobby tubeless-ready trail tyres",
    brakes: "Hydraulic disc brakes for modulated descent control",
  },
  "weekend-fitness": {
    archetype: "All-Road Fitness Explorer",
    tagline: "Balanced comfort and speed for morning park loops, canal paths, and mixed city roads.",
    categories: ["hybrid-bikes", "road-bikes", "city-bikes"],
    tyre: "32–38mm versatile all-road tyres",
    brakes: "Disc brakes for reliable all-season braking",
  },
  "electric-commute": {
    archetype: "Zero-Sweat E-Cruiser",
    tagline: "Pedal-assist momentum for effortless hill climbs and arrive-fresh daily commutes.",
    categories: ["electric-bikes", "city-bikes"],
    tyre: "38–45mm cushioned commuter tyres",
    brakes: "Disc brakes rated for higher e-bike speeds",
  },
};

export function computeBiomechanicalProfile(input: RideDnaInput): BiomechanicalProfile {
  const height = Math.max(125, Math.min(215, input.heightCm));
  const inseam = input.inseamCm && input.inseamCm >= 50 ? input.inseamCm : Math.round(height * 0.465);
  const saddleHeightCm = Math.round(inseam * 0.883 * 10) / 10;
  const meta = ARCHETYPE_MAP[input.terrain];

  let frameSizeLabel = "M (54 cm / 17\")";
  let recommendedSizeTokens = ["M", "54", "17", "17.5", "18"];

  if (height < 160) {
    frameSizeLabel = input.terrain === "tarmac-endurance" ? "XS (48–50 cm)" : "XS / S (15\")";
    recommendedSizeTokens = ["XS", "48", "50", "15", "S"];
  } else if (height < 170) {
    frameSizeLabel = input.terrain === "tarmac-endurance" ? "S (52 cm)" : "S (16\")";
    recommendedSizeTokens = ["S", "52", "16", "M"];
  } else if (height < 179) {
    frameSizeLabel = input.terrain === "tarmac-endurance" ? "M (54 cm)" : "M (17–18\")";
    recommendedSizeTokens = ["M", "54", "17", "17.5", "18"];
  } else if (height < 187) {
    frameSizeLabel = input.terrain === "tarmac-endurance" ? "L (56 cm)" : "L (19–20\")";
    recommendedSizeTokens = ["L", "56", "19", "20"];
  } else {
    frameSizeLabel = input.terrain === "tarmac-endurance" ? "XL (58 cm)" : "XL (21\")";
    recommendedSizeTokens = ["XL", "58", "60", "21"];
  }

  const cockpitReachNote =
    input.posture === "aero"
      ? "Longer stem & lower bar drop for aerodynamic efficiency on open stretches."
      : input.posture === "upright"
        ? "Higher stack & shorter reach to relieve neck, wrist, and lower-back pressure in traffic."
        : "Neutral stack-to-reach balance for 60–100 km endurance comfort without sacrificing pace.";

  return {
    archetype: meta.archetype,
    archetypeTagline: meta.tagline,
    frameSizeLabel,
    recommendedSizeTokens,
    saddleHeightCm,
    cockpitReachNote,
    recommendedTyreProfile: meta.tyre,
    recommendedBrakes: meta.brakes,
    targetCategorySlugs: meta.categories,
  };
}

function findBestVariant(
  variants: CatalogItemSummary["variants"],
  tokens: string[],
): { id: string; size: string } | null {
  const inStock = variants.filter((v) => v.available > 0);
  const pool = inStock.length > 0 ? inStock : variants;
  if (pool.length === 0) return null;

  for (const token of tokens) {
    const upper = token.toUpperCase();
    const match = pool.find((v) => v.size.toUpperCase().includes(upper));
    if (match) return { id: match.id, size: match.size };
  }
  return { id: pool[0].id, size: pool[0].size };
}

export function scoreCatalogForRideDna(
  items: CatalogItemSummary[],
  input: RideDnaInput,
  profile: BiomechanicalProfile,
): ScoredBikeMatch[] {
  const bikeItems = items.filter((item) =>
    ["road-bikes", "mountain-bikes", "hybrid-bikes", "city-bikes", "electric-bikes", "kids-bikes"].includes(
      item.categorySlug,
    ),
  );

  const scored = bikeItems.map((item) => {
    let score = 45;
    const reasons: string[] = [];

    const catIndex = profile.targetCategorySlugs.indexOf(item.categorySlug);
    if (catIndex === 0) {
      score += 28;
      reasons.push(`Primary ${item.categoryName.toLowerCase()} match for ${profile.archetype} terrain`);
    } else if (catIndex > 0) {
      score += 18;
      reasons.push(`Versatile ${item.categoryName.toLowerCase()} option for your riding style`);
    } else {
      score -= 12;
    }

    if (item.price <= input.budgetMax) {
      score += 12;
      reasons.push(`Fits within your ₹${input.budgetMax.toLocaleString("en-IN")} budget`);
    } else if (item.price <= input.budgetMax * 1.15) {
      score += 2;
      reasons.push("Slightly above target budget with higher-tier spec value");
    } else {
      score -= 18;
    }

    const brakeLower = (item.brakeType || "").toLowerCase();
    if (brakeLower.includes("hydraulic")) {
      score += input.terrain === "mountain-trail" || input.terrain === "city-monsoon" ? 8 : 4;
      reasons.push(`${item.brakeType} for confident wet-weather and descent stopping`);
    } else if (brakeLower.includes("disc")) {
      score += 5;
      reasons.push(`${item.brakeType} for reliable all-weather control`);
    }

    if (input.weeklyKm >= 80 && item.gearCount && item.gearCount >= 16) {
      score += 5;
      reasons.push(`${item.gearCount}-speed drivetrain suited for ${input.weeklyKm} km/week cadence`);
    } else if (item.gearCount && item.gearCount >= 7) {
      score += 2;
    }

    if (input.terrain === "mountain-trail" && item.suspensionType && !item.suspensionType.toLowerCase().includes("rigid")) {
      score += 5;
      reasons.push(`${item.suspensionType} suspension absorbs rough trail chatter`);
    }

    if (item.material && (item.material.toLowerCase().includes("carbon") || item.material.toLowerCase().includes("alloy") || item.material.toLowerCase().includes("aluminum"))) {
      score += 3;
    }

    if (!item.inStock) {
      score -= 25;
    }

    const bestVariant = findBestVariant(item.variants, profile.recommendedSizeTokens);
    const clampedScore = Math.max(35, Math.min(99, Math.round(score)));

    return {
      productId: item.id,
      fitScore: clampedScore,
      recommendedVariantId: bestVariant?.id ?? null,
      recommendedSize: bestVariant?.size ?? null,
      reasons: reasons.slice(0, 3),
    };
  });

  return scored.sort((a, b) => b.fitScore - a.fitScore);
}

export interface ParsedConciergeIntent {
  maxPrice?: number;
  minPrice?: number;
  categorySlugs: string[];
  keywords: string[];
  wantsComparison: boolean;
  wantsSizing: boolean;
  heightCm?: number;
}

export function parseConciergeQuery(query: string): ParsedConciergeIntent {
  const lower = query.toLowerCase();
  const categorySlugs: string[] = [];

  if (/\b(mtb|mountain|trail|off-?road|offroad|ghats)\b/.test(lower)) categorySlugs.push("mountain-bikes");
  if (/\b(road|peloton|aero|racing|endurance|drop bar)\b/.test(lower)) categorySlugs.push("road-bikes");
  if (/\b(hybrid|fitness|gravel|all-?road)\b/.test(lower)) categorySlugs.push("hybrid-bikes");
  if (/\b(city|commute|commuter|urban|pothole|monsoon)\b/.test(lower)) categorySlugs.push("city-bikes", "hybrid-bikes");
  if (/\b(electric|ebike|e-bike|pedal assist|battery|motor)\b/.test(lower)) categorySlugs.push("electric-bikes");
  if (/\b(kid|child|children|junior|boy|girl)\b/.test(lower)) categorySlugs.push("kids-bikes");

  let maxPrice: number | undefined;
  const underMatch = lower.match(/(?:under|below|less than|max|within|budget)\s*(?:rs\.?|inr|₹)?\s*([\d,]+)\s*(k)?/i);
  if (underMatch) {
    const raw = Number(underMatch[1].replace(/,/g, ""));
    if (Number.isFinite(raw) && raw > 0) {
      maxPrice = underMatch[2] ? raw * 1000 : raw;
    }
  }

  let minPrice: number | undefined;
  const aboveMatch = lower.match(/(?:above|over|more than|min)\s*(?:rs\.?|inr|₹)?\s*([\d,]+)\s*(k)?/i);
  if (aboveMatch) {
    const raw = Number(aboveMatch[1].replace(/,/g, ""));
    if (Number.isFinite(raw) && raw > 0) {
      minPrice = aboveMatch[2] ? raw * 1000 : raw;
    }
  }

  let heightCm: number | undefined;
  const cmMatch = lower.match(/(\d{3})\s*cm/);
  if (cmMatch) {
    heightCm = Number(cmMatch[1]);
  } else {
    const ftMatch = lower.match(/(\d)\s*(?:'|ft|feet)\s*(\d{1,2})?/);
    if (ftMatch) {
      const feet = Number(ftMatch[1]);
      const inches = Number(ftMatch[2] || 0);
      heightCm = Math.round((feet * 12 + inches) * 2.54);
    }
  }

  const stopWords = new Set([
    "best", "bike", "bikes", "bicycle", "bicycles", "cycle", "for", "with", "under", "below",
    "above", "what", "which", "should", "buy", "need", "want", "find", "show", "me", "the",
    "and", "or", "in", "on", "to", "a", "an", "is", "are", "how", "compare", "vs", "size",
    "indian", "india", "roads", "road", "good", "recommend", "suggest", "budget", "price",
  ]);

  const keywords = lower
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w) && !/^\d+k?$/.test(w));

  return {
    maxPrice,
    minPrice,
    categorySlugs: Array.from(new Set(categorySlugs)),
    keywords: Array.from(new Set(keywords)),
    wantsComparison: /\b(compare|vs|versus|difference|better)\b/.test(lower),
    wantsSizing: /\b(size|sizing|height|tall|inseam|frame|fit)\b/.test(lower),
    heightCm,
  };
}

export interface ProductInsights {
  indianRoadScore: number;
  indianRoadVerdict: string;
  riderArchetype: string;
  pros: string[];
  watchOuts: string[];
  bestFor: string[];
  reviewSentiment: string;
}

export function synthesizeProductInsights(
  item: CatalogItemSummary,
  reviewComments: string[],
): ProductInsights {
  const pros: string[] = [];
  const watchOuts: string[] = [];
  const bestFor: string[] = [];
  let roadScore = 76;

  const brake = (item.brakeType || "").toLowerCase();
  const susp = (item.suspensionType || "").toLowerCase();
  const mat = (item.material || "").toLowerCase();
  const cat = item.categorySlug;

  if (brake.includes("hydraulic")) {
    roadScore += 10;
    pros.push("Hydraulic disc brakes deliver effortless one-finger stopping in monsoon rain.");
  } else if (brake.includes("disc")) {
    roadScore += 6;
    pros.push("Mechanical disc brakes stay consistent across puddles and dusty commutes.");
  } else if (brake) {
    watchOuts.push("Rim brakes require longer stopping distance in heavy monsoon downpours.");
  }

  if (susp && !susp.includes("rigid")) {
    roadScore += 8;
    pros.push(`${item.suspensionType} suspension smooths out broken tarmac, speed-breakers, and gravel.`);
  } else if (cat === "road-bikes") {
    roadScore -= 2;
    watchOuts.push("Rigid road fork transmits sharp pothole impacts — keep tyres at optimal PSI.");
  }

  if (mat.includes("carbon")) {
    pros.push("Carbon frame construction damps road buzz while keeping climbing weight low.");
    watchOuts.push("Use a torque wrench on seatpost and stem bolts; avoid clamped car racks.");
  } else if (mat.includes("alloy") || mat.includes("aluminum") || mat.includes("aluminium")) {
    roadScore += 4;
    pros.push("6061/lightweight alloy frame balances rust resistance with crisp acceleration.");
  } else if (mat.includes("steel") || mat.includes("chromoly")) {
    roadScore += 4;
    pros.push("Steel tubing offers natural vibration absorption and durable daily resilience.");
  }

  if (item.gearCount) {
    if (item.gearCount >= 18) {
      pros.push(`${item.gearCount}-speed gearing gives wide cadence range for flyovers and ghat climbs.`);
    } else if (item.gearCount >= 7) {
      pros.push(`${item.gearCount}-speed drivetrain handles urban inclines with low maintenance.`);
    } else {
      watchOuts.push("Limited gear range — best suited for flatter city loops.");
    }
  }

  if (item.weight && item.weight <= 11.5) {
    pros.push(`Lightweight ${item.weight} kg build makes carrying up stairs and accelerating effortless.`);
  }

  let riderArchetype = "All-Road Fitness Explorer";
  if (cat === "mountain-bikes") {
    riderArchetype = "Ghats Trail Blazer";
    bestFor.push("Weekend trails", "Broken city roads", "Steep climbs");
  } else if (cat === "road-bikes") {
    riderArchetype = "Dawn Peloton Chaser";
    bestFor.push("Highway endurance", "Group rides", "Speed training");
  } else if (cat === "hybrid-bikes") {
    riderArchetype = "Monsoon Urban Navigator";
    bestFor.push("Daily office commute", "Morning fitness", "Mixed tarmac");
  } else if (cat === "electric-bikes") {
    riderArchetype = "Zero-Sweat E-Cruiser";
    bestFor.push("Effortless commuting", "Hilly neighbourhoods", "Car-replacement rides");
  } else if (cat === "city-bikes") {
    riderArchetype = "Urban Cruiser";
    bestFor.push("Neighbourhood errands", "Upright comfort", "Low-maintenance riding");
  } else {
    riderArchetype = "Essential Gear & Upgrade";
    bestFor.push("Safety & visibility", "Workshop reliability", "Daily ride prep");
  }

  if (watchOuts.length === 0) {
    watchOuts.push("Pair with a rechargeable tail light and helmet before hitting early-morning traffic.");
  }

  const clampedRoadScore = Math.max(60, Math.min(98, roadScore));
  const indianRoadVerdict =
    clampedRoadScore >= 88
      ? "Highly tuned for Indian tarmac, speed-breakers, and monsoon braking."
      : clampedRoadScore >= 78
        ? "Well balanced for Indian city roads and weekend highway loops."
        : "Best enjoyed on smoother tarmac and dedicated morning routes.";

  let reviewSentiment = "No verified rider reviews yet — spec analysis is based on frame & component telemetry.";
  if (reviewComments.length > 0) {
    const joined = reviewComments.join(" ").toLowerCase();
    const highlights: string[] = [];
    if (/comfort|smooth|easy/.test(joined)) highlights.push("ride comfort");
    if (/brake|stop/.test(joined)) highlights.push("braking confidence");
    if (/light|fast|speed/.test(joined)) highlights.push("pace & responsiveness");
    if (/value|worth|price/.test(joined)) highlights.push("value for money");
    reviewSentiment =
      highlights.length > 0
        ? `Riders frequently praise its ${highlights.join(", ")} across ${reviewComments.length} verified review${reviewComments.length === 1 ? "" : "s"}.`
        : `Rated ${item.rating.toFixed(1)}/5 across ${item.reviewCount} verified rider review${item.reviewCount === 1 ? "" : "s"}.`;
  }

  return {
    indianRoadScore: clampedRoadScore,
    indianRoadVerdict,
    riderArchetype,
    pros: pros.slice(0, 4),
    watchOuts: watchOuts.slice(0, 2),
    bestFor,
    reviewSentiment,
  };
}
