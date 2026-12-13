"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowRight, Minus, Plus, ShoppingBag } from "lucide-react";
import type { Product } from "@/types";
import { formatINR } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { StarRating } from "@/components/ui/StarRating";
import { useAddToCart } from "@/hooks/useCart";
import { useMe } from "@/hooks/useAuth";
import { apiMessage } from "@/lib/api";
import { useUIStore } from "@/store/ui";

export function QuickView({
  product,
  open,
  onClose,
}: {
  product: Product;
  open: boolean;
  onClose: () => void;
}) {
  const available = product.variants.filter((v) => v.isActive);
  const [variantId, setVariantId] = useState(available.find((v) => v.inStock)?.id ?? available[0]?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const { data: user } = useMe();
  const add = useAddToCart();
  const router = useRouter();
  const openCart = useUIStore((state) => state.openCart);
  const variant = available.find((v) => v.id === variantId);

  useEffect(() => {
    if (open) setQuantity(1);
  }, [open]);

  const handleAdd = async () => {
    if (!variant) return;
    if (!user) {
      toast.error("Sign in to add this bicycle to your cart");
      onClose();
      router.push(`/account/login?next=/products/${product.slug}`);
      return;
    }
    try {
      await add.mutateAsync({ variantId: variant.id, quantity });
      toast.success("Added to your cart");
      onClose();
      openCart();
    } catch (error) {
      toast.error(apiMessage(error));
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Quick add" className="max-w-2xl">
      <div className="grid gap-5 sm:grid-cols-[42%_1fr]">
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-white">
          {product.images[0] ? (
            <Image
              src={product.images[0].url}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 90vw, 280px"
              className="object-cover"
            />
          ) : null}
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-400">
            {product.brand} · {product.category?.name}
          </p>
          <h3 className="mt-1 font-display text-xl font-semibold tracking-tight">{product.name}</h3>
          <StarRating value={product.rating} count={product.reviewCount} className="mt-2" />
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-lg font-bold">{formatINR(variant?.price ?? product.priceFrom)}</span>
            {product.compareAtPrice ? (
              <span className="text-xs text-ink-400 line-through">{formatINR(product.compareAtPrice)}</span>
            ) : null}
          </div>
          <p className="mt-2 line-clamp-2 text-sm text-ink-500">{product.shortDescription}</p>

          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold text-ink-600">Choose a variant</p>
            <div className="flex flex-wrap gap-2">
              {available.map((option) => (
                <button
                  key={option.id}
                  onClick={() => setVariantId(option.id)}
                  disabled={!option.inStock}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                    variantId === option.id
                      ? "border-ink bg-ink text-paper"
                      : "border-ink/15 bg-white hover:border-ink"
                  } disabled:cursor-not-allowed disabled:opacity-40`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-white/30"
                    style={{ backgroundColor: option.colorHex || "#111827" }}
                  />
                  {option.size} · {option.color}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <div className="flex items-center rounded-full border border-ink/15 bg-white">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-2"
                aria-label="Decrease quantity"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-7 text-center text-sm font-semibold">{quantity}</span>
              <button
                onClick={() => setQuantity((q) => Math.min(variant?.stock ?? 1, q + 1))}
                className="p-2"
                aria-label="Increase quantity"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            <Button
              onClick={handleAdd}
              disabled={!variant?.inStock || add.isPending}
              loading={add.isPending}
              className="flex-1"
            >
              <ShoppingBag className="h-4 w-4" />
              {variant?.inStock ? "Add to cart" : "Out of stock"}
            </Button>
          </div>
          <Link
            href={`/products/${product.slug}`}
            onClick={onClose}
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-ink-500 hover:text-ink"
          >
            View full details <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </Modal>
  );
}
