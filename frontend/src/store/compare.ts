"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Product } from "@/types";

export interface CompareItem {
  id: string;
  name: string;
  slug: string;
  brand: string;
  category: string | null;
  price: number;
  compareAtPrice: number | null;
  discountPercent: number;
  gstRate: number;
  variantsSummary: string;
  material: string | null;
  wheelSize: string | null;
  gearCount: number | null;
  brakeType: string | null;
  suspensionType: string | null;
  weight: number | null;
  inStock: boolean;
  rating: number;
  image: string | null;
}

export const MAX_COMPARE = 3;

interface CompareState {
  items: CompareItem[];
  add: (product: Product) => { ok: boolean; message: string };
  remove: (id: string) => void;
  clear: () => void;
  has: (id: string) => boolean;
}

export const useCompareStore = create<CompareState>()(
  persist(
    (set, get) => ({
      items: [],
      add: (product) => {
        const exists = get().items.some((item) => item.id === product.id);
        if (exists) return { ok: true, message: "Already in your comparison" };
        if (get().items.length >= MAX_COMPARE) {
          return { ok: false, message: `You can compare up to ${MAX_COMPARE} bicycles` };
        }
        set({
          items: [
            ...get().items,
            {
              id: product.id,
              name: product.name,
              slug: product.slug,
              brand: product.brand,
              category: product.category?.name ?? null,
              price: product.priceFrom,
              compareAtPrice: product.compareAtPrice,
              discountPercent: product.discountPercent,
              gstRate: product.gstRate ?? 5,
              variantsSummary:
                product.variants.length > 0
                  ? `${Array.from(new Set(product.variants.map((v) => v.size))).join(", ")} (${product.variants.length} option${product.variants.length === 1 ? "" : "s"})`
                  : "Standard",
              material: product.material,
              wheelSize: product.wheelSize,
              gearCount: product.gearCount,
              brakeType: product.brakeType,
              suspensionType: product.suspensionType,
              weight: product.weight,
              inStock: product.inStock,
              rating: product.rating,
              image: product.images[0]?.url ?? null,
            },
          ],
        });
        return { ok: true, message: "Added to comparison" };
      },
      remove: (id) => set({ items: get().items.filter((item) => item.id !== id) }),
      clear: () => set({ items: [] }),
      has: (id) => get().items.some((item) => item.id === id),
    }),
    { name: "maharaja-compare", version: 1 },
  ),
);
