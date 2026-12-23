"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { api, apiMessage } from "@/lib/api";
import { formatINR } from "@/lib/utils";
import { useAddToCart } from "@/hooks/useCart";
import type { AICartAdvisorResponse } from "@/types";

export function CartGearAdvisor({
  productIds,
  onNavigate,
}: {
  productIds: string[];
  onNavigate: () => void;
}) {
  const [advisor, setAdvisor] = useState<AICartAdvisorResponse | null>(null);
  const addToCart = useAddToCart();

  const idsKey = productIds.slice().sort().join(",");

  useEffect(() => {
    if (!idsKey) {
      setAdvisor(null);
      return;
    }
    let active = true;
    api<AICartAdvisorResponse>("/ai/cart-advisor", {
      method: "POST",
      body: JSON.stringify({ productIds }),
    })
      .then((data) => {
        if (active) setAdvisor(data);
      })
      .catch(() => {
        if (active) setAdvisor(null);
      });
    return () => {
      active = false;
    };
  }, [idsKey]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!advisor || advisor.suggestions.length === 0) return null;

  const handleQuickAdd = async (variantId: string, name: string) => {
    try {
      await addToCart.mutateAsync({ variantId, quantity: 1 });
      toast.success(`Added ${name} to cart`);
    } catch (error) {
      toast.error(apiMessage(error));
    }
  };

  return (
    <div className="mt-6 rounded-2xl border border-ink/10 bg-ink-50/70 p-3.5">
      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink">
        <Sparkles className="h-3.5 w-3.5 text-ruby" />
        {advisor.headline}
      </div>
      <div className="mt-2.5 space-y-2">
        {advisor.suggestions.map((item) => (
          <div
            key={item.product.id}
            className="flex items-center justify-between gap-2 rounded-xl bg-white p-2.5 shadow-sm"
          >
            <div className="min-w-0 flex-1">
              <Link
                href={`/products/${item.product.slug}`}
                onClick={onNavigate}
                className="block truncate text-xs font-semibold hover:underline"
              >
                {item.product.name}
              </Link>
              <p className="truncate text-[11px] text-ink-400">
                {formatINR(item.product.priceFrom)} · {item.reason}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleQuickAdd(item.recommendedVariantId, item.product.name)}
              disabled={addToCart.isPending}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ink px-2.5 py-1 text-[11px] font-semibold text-lime transition hover:bg-ink-800 disabled:opacity-50"
            >
              <Plus className="h-3 w-3" /> Add
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
