import { aiProvider } from "../../config/env";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../middleware/errorHandler";
import { productInclude, ratingsFor } from "../../repositories/product.repository";
import { serializeProduct } from "../products/product.serializer";
import {
  CatalogItemSummary,
  computeBiomechanicalProfile,
  parseConciergeQuery,
  RideDnaInput,
  scoreCatalogForRideDna,
  synthesizeProductInsights,
} from "./ai.engine";
import { generateGroundedNarrative } from "./ai.llm";

const BIKE_CATEGORIES = new Set([
  "road-bikes",
  "mountain-bikes",
  "hybrid-bikes",
  "city-bikes",
  "electric-bikes",
  "kids-bikes",
]);

function toCatalogSummary(serialized: ReturnType<typeof serializeProduct>): CatalogItemSummary {
  return {
    id: serialized.id,
    name: serialized.name,
    slug: serialized.slug,
    brand: serialized.brand,
    categorySlug: serialized.category?.slug || "",
    categoryName: serialized.category?.name || "",
    price: serialized.priceFrom,
    material: serialized.material,
    wheelSize: serialized.wheelSize,
    gearCount: serialized.gearCount,
    brakeType: serialized.brakeType,
    suspensionType: serialized.suspensionType,
    weight: serialized.weight,
    rating: serialized.rating,
    reviewCount: serialized.reviewCount,
    inStock: serialized.inStock,
    tags: serialized.tags,
    shortDescription: serialized.shortDescription,
    description: serialized.description || "",
    variants: serialized.variants.map((v) => ({
      id: v.id,
      size: v.size,
      color: v.color,
      available: v.stock,
      price: v.price,
    })),
  };
}

async function fetchActiveSerializedCatalog() {
  const products = await prisma.product.findMany({
    where: { isActive: true },
    include: productInclude,
    orderBy: [{ isBestseller: "desc" }, { isFeatured: "desc" }, { createdAt: "desc" }],
    take: 100,
  });
  const ratings = await ratingsFor(products.map((p) => p.id));
  return products.map((p) => serializeProduct(p, { rating: ratings.get(p.id) }));
}

export async function buildRideDna(input: RideDnaInput) {
  const profile = computeBiomechanicalProfile(input);
  const catalog = await fetchActiveSerializedCatalog();
  const summaries = catalog.map(toCatalogSummary);
  const catalogById = new Map(catalog.map((p) => [p.id, p]));

  const scored = scoreCatalogForRideDna(summaries, input, profile).slice(0, 4);
  const recommendations = scored
    .map((match) => {
      const product = catalogById.get(match.productId);
      if (!product) return null;
      return {
        product,
        fitScore: match.fitScore,
        recommendedVariantId: match.recommendedVariantId,
        recommendedSize: match.recommendedSize,
        reasons: match.reasons,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const accessories = catalog
    .filter((p) => !BIKE_CATEGORIES.has(p.category?.slug || "") && p.inStock && p.variants.length > 0)
    .slice(0, 3)
    .map((product) => {
      const firstAvailable = product.variants.find((v) => v.stock > 0) || product.variants[0];
      return {
        product,
        recommendedVariantId: firstAvailable.id,
        recommendedSize: firstAvailable.size,
        reason: `Essential ${product.category?.name?.toLowerCase() || "gear"} for ${profile.archetype} rides`,
      };
    });

  const topNames = recommendations.map((r) => `${r.product.name} (₹${r.product.priceFrom.toLocaleString("en-IN")}, ${r.fitScore}% fit)`).join("; ");
  const llmSummary = await generateGroundedNarrative(
    "You are the Ride DNA & Bike Fit specialist at Maharaja Cycle Stores (Pollachi, Tamil Nadu). Write a concise 2-sentence personalized fit summary grounded strictly in the provided bike names and rider telemetry. Do not invent any products.",
    `Rider: ${input.heightCm}cm, terrain=${input.terrain}, posture=${input.posture}, weeklyKm=${input.weeklyKm}, budget=₹${input.budgetMax}. Archetype: ${profile.archetype}. Frame: ${profile.frameSizeLabel}. Top matches: ${topNames}.`,
  );

  const aiSummary =
    llmSummary ||
    `As a ${profile.archetype}, your ideal starting frame is ${profile.frameSizeLabel} with a ~${profile.saddleHeightCm} cm saddle height. ${
      recommendations[0]
        ? `Our top catalog match is the ${recommendations[0].product.name} (${recommendations[0].fitScore}% fit score) paired with ${profile.recommendedTyreProfile}.`
        : "Explore our curated rides below tailored to your geometry."
    }`;

  return {
    engine: aiProvider,
    profile,
    aiSummary,
    recommendations,
    kitAddOns: accessories,
  };
}

export async function askConcierge(input: { message: string; productSlug?: string }) {
  const intent = parseConciergeQuery(input.message);
  const catalog = await fetchActiveSerializedCatalog();

  let focusedProduct: ReturnType<typeof serializeProduct> | null = null;
  if (input.productSlug) {
    focusedProduct = catalog.find((p) => p.slug === input.productSlug) || null;
  }

  let candidates = catalog.filter((p) => p.inStock);
  if (intent.categorySlugs.length > 0) {
    const catMatches = candidates.filter((p) => intent.categorySlugs.includes(p.category?.slug || ""));
    if (catMatches.length > 0) candidates = catMatches;
  }
  if (intent.maxPrice !== undefined) {
    const budgetMatches = candidates.filter((p) => p.priceFrom <= intent.maxPrice!);
    if (budgetMatches.length > 0) candidates = budgetMatches;
  }
  if (intent.minPrice !== undefined) {
    const minMatches = candidates.filter((p) => p.priceFrom >= intent.minPrice!);
    if (minMatches.length > 0) candidates = minMatches;
  }

  const scored = candidates
    .map((p) => {
      const haystack = `${p.name} ${p.brand} ${p.category?.name || ""} ${p.material || ""} ${p.brakeType || ""} ${p.suspensionType || ""} ${p.tags.join(" ")} ${p.shortDescription || ""}`.toLowerCase();
      let score = p.isBestseller ? 3 : p.isFeatured ? 2 : 0;
      for (const kw of intent.keywords) {
        if (haystack.includes(kw)) score += 5;
      }
      if (focusedProduct && p.id === focusedProduct.id) score += 10;
      return { product: p, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((s) => s.product);

  const sizingProfile = intent.heightCm
    ? computeBiomechanicalProfile({
        heightCm: intent.heightCm,
        terrain: intent.categorySlugs.includes("mountain-bikes")
          ? "mountain-trail"
          : intent.categorySlugs.includes("road-bikes")
            ? "tarmac-endurance"
            : "city-monsoon",
        posture: "balanced",
        weeklyKm: 40,
        budgetMax: intent.maxPrice || 50000,
      })
    : null;

  const catalogContext = scored
    .map(
      (p) =>
        `${p.name} by ${p.brand} (₹${p.priceFrom.toLocaleString("en-IN")}, ${p.category?.name || "Bike"}, ${p.brakeType || "standard brakes"}, ${p.gearCount || 1}-speed, ${p.material || "alloy"})`,
    )
    .join(" | ");

  const focusedContext = focusedProduct
    ? `Currently viewing: ${focusedProduct.name} (₹${focusedProduct.priceFrom.toLocaleString("en-IN")}, ${focusedProduct.material || "alloy"}, ${focusedProduct.brakeType || "standard brakes"}, ${focusedProduct.gearCount || 1}-speed).`
    : "";

  const llmReply = await generateGroundedNarrative(
    "You are the AI Mechanic & Concierge at Maharaja Cycle Stores (Pollachi, Tamil Nadu). Answer the rider concisely in 2-4 sentences using ONLY the provided catalog products and specs. Mention prices in ₹ INR. Never invent bikes or specs.",
    `Question: "${input.message}". ${focusedContext} ${sizingProfile ? `Estimated frame size for ${intent.heightCm}cm: ${sizingProfile.frameSizeLabel}, saddle height ~${sizingProfile.saddleHeightCm}cm.` : ""} Matching catalog: ${catalogContext}`,
  );

  let reply = llmReply;
  if (!reply) {
    if (sizingProfile) {
      reply = `For a ${intent.heightCm} cm rider, I recommend a ${sizingProfile.frameSizeLabel} frame with ~${sizingProfile.saddleHeightCm} cm saddle height. Based on your request, check out ${scored.map((p) => `${p.name} (₹${p.priceFrom.toLocaleString("en-IN")})`).join(", ")} below.`;
    } else if (focusedProduct && intent.keywords.length === 0) {
      reply = `Looking at the ${focusedProduct.name} (₹${focusedProduct.priceFrom.toLocaleString("en-IN")}): it features a ${focusedProduct.material || "durable"} frame${focusedProduct.brakeType ? `, ${focusedProduct.brakeType} brakes` : ""}${focusedProduct.gearCount ? `, and a ${focusedProduct.gearCount}-speed drivetrain` : ""}. It's a strong pick if you want ${focusedProduct.category?.name?.toLowerCase() || "reliable"} performance on Indian roads.`;
    } else if (scored.length > 0) {
      reply = `Here are the best matches from our live workshop catalog${intent.maxPrice ? ` under ₹${intent.maxPrice.toLocaleString("en-IN")}` : ""}: ${scored.map((p) => `${p.name} (₹${p.priceFrom.toLocaleString("en-IN")})`).join(", ")}. Tap any bike below to inspect its frame sizes and specs.`;
    } else {
      reply = "I couldn't find an exact match in stock for those constraints. Try adjusting your budget or ask me about Road, Mountain, Hybrid, or Electric bikes!";
    }
  }

  return {
    engine: aiProvider,
    reply,
    suggestedProducts: scored,
    sizingTip: sizingProfile
      ? { frameSize: sizingProfile.frameSizeLabel, saddleHeightCm: sizingProfile.saddleHeightCm }
      : null,
  };
}

export async function getProductInsights(slug: string) {
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      ...productInclude,
      reviews: {
        where: { isApproved: true },
        select: { comment: true, title: true, rating: true },
        orderBy: { createdAt: "desc" },
        take: 15,
      },
    },
  });

  if (!product || !product.isActive) {
    throw new ApiError(404, "Bicycle not found");
  }

  const ratings = await ratingsFor([product.id]);
  const serialized = serializeProduct(product, { rating: ratings.get(product.id) });
  const summary = toCatalogSummary(serialized);
  const reviewTexts = product.reviews.map((r) => [r.title, r.comment].filter(Boolean).join(" "));

  const insights = synthesizeProductInsights(summary, reviewTexts);

  return {
    engine: aiProvider,
    productSlug: slug,
    ...insights,
  };
}

export async function getCartAdvisor(productIds: string[]) {
  const catalog = await fetchActiveSerializedCatalog();
  const inCartSet = new Set(productIds);
  const cartProducts = catalog.filter((p) => inCartSet.has(p.id));
  const hasBike = cartProducts.some((p) => BIKE_CATEGORIES.has(p.category?.slug || ""));

  const suggestions = catalog
    .filter((p) => !inCartSet.has(p.id) && p.inStock && p.variants.length > 0)
    .filter((p) => (hasBike ? !BIKE_CATEGORIES.has(p.category?.slug || "") : true))
    .slice(0, 3)
    .map((product) => {
      const variant = product.variants.find((v) => v.stock > 0) || product.variants[0];
      const reason = hasBike
        ? `Pairs with your bike for safer Indian road & night riding`
        : `Popular workshop-approved pick to complete your ride setup`;
      return {
        product,
        recommendedVariantId: variant.id,
        recommendedSize: variant.size,
        reason,
      };
    });

  return {
    engine: aiProvider,
    headline: hasBike
      ? "Complete your ride kit before checkout"
      : "Smart workshop pairings for your cart",
    suggestions,
  };
}
