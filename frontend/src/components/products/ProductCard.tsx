"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { GitCompareArrows, Heart, ShoppingBag } from "lucide-react";
import type { Product } from "@/types";
import { cn, formatINR } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { StarRating } from "@/components/ui/StarRating";
import { useWishlist, useWishlistMutations } from "@/hooks/useWishlist";
import { useMe } from "@/hooks/useAuth";
import { useCompareStore } from "@/store/compare";
import { QuickView } from "./QuickView";

export function ProductCard({
  product,
  priority = false,
  className,
}: {
  product: Product;
  priority?: boolean;
  className?: string;
}) {
  const [quickView, setQuickView] = useState(false);
  const { data: user } = useMe();
  const { data: wishlist } = useWishlist();
  const { add, remove } = useWishlistMutations();
  const compare = useCompareStore();
  const router = useRouter();

  const saved = wishlist?.items.some((item) => item.product.id === product.id) ?? false;
  const inCompare = compare.items.some((item) => item.id === product.id);
  const primary = product.images[0]?.url;
  const secondary = product.images[1]?.url ?? primary;

  const toggleWishlist = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (!user) {
      toast.error("Sign in to save bicycles to your wishlist");
      router.push(`/account/login?next=/products/${product.slug}`);
      return;
    }
    if (saved) {
      remove.mutate(product.id, { onSuccess: () => toast.success("Removed from wishlist") });
    } else {
      add.mutate(product.id, { onSuccess: () => toast.success("Saved to wishlist") });
    }
  };

  const toggleCompare = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (inCompare) {
      compare.remove(product.id);
      toast.success("Removed from comparison");
    } else {
      const result = compare.add(product);
      if (result.ok) toast.success(result.message);
      else toast.error(result.message);
    }
  };

  return (
    <>
      <article className={cn("group relative", className)}>
        <Link
          href={`/products/${product.slug}`}
          className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-4 focus-visible:ring-offset-paper"
        >
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-white">
            {primary ? (
              <>
                <Image
                  src={primary}
                  alt={product.images[0]?.altText || product.name}
                  fill
                  priority={priority}
                  sizes="(max-width: 640px) 92vw, (max-width: 1024px) 44vw, 30vw"
                  className="object-cover transition duration-500 group-hover:scale-[1.03] group-hover:opacity-0"
                />
                <Image
                  src={secondary}
                  alt=""
                  fill
                  sizes="(max-width: 640px) 92vw, (max-width: 1024px) 44vw, 30vw"
                  className="object-cover opacity-0 transition duration-500 group-hover:scale-[1.03] group-hover:opacity-100"
                />
              </>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-ink-300">No image</div>
            )}

            <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
              {product.discountPercent > 0 ? <Badge tone="flame">{product.discountPercent}% off</Badge> : null}
              {product.isNewArrival ? <Badge tone="lime">New</Badge> : null}
              {product.isBestseller && !product.isNewArrival ? <Badge tone="dark">Bestseller</Badge> : null}
            </div>

            <button
              onClick={toggleWishlist}
              aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
              aria-pressed={saved}
              className={cn(
                "absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-ink shadow-sm backdrop-blur transition hover:bg-white",
                saved && "text-flame",
              )}
            >
              <Heart className={cn("h-4 w-4", saved && "fill-current")} />
            </button>

            <div className="absolute inset-x-3 bottom-3 flex translate-y-2 items-center gap-2 opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
              <button
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  setQuickView(true);
                }}
                className="flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-ink text-xs font-semibold text-paper hover:bg-ink-800"
              >
                <ShoppingBag className="h-3.5 w-3.5" /> Quick add
              </button>
              <button
                onClick={toggleCompare}
                aria-label={inCompare ? "Remove from comparison" : "Add to comparison"}
                className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-ink shadow-sm backdrop-blur transition hover:bg-white",
                  inCompare && "bg-lime",
                )}
              >
                <GitCompareArrows className="h-4 w-4" />
              </button>
            </div>

            {!product.inStock ? (
              <div className="absolute inset-0 flex items-center justify-center bg-paper/60 backdrop-blur-[1px]">
                <span className="rounded-full bg-ink px-4 py-2 text-xs font-semibold text-paper">
                  Out of stock
                </span>
              </div>
            ) : null}
          </div>

          <div className="mt-3.5 px-0.5">
            <div className="flex items-center justify-between gap-2">
              <p className="max-w-[55%] truncate text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-400">
                {product.brand}
              </p>
              <span className="hidden sm:block">
                <StarRating value={product.rating} count={product.reviewCount} />
              </span>
            </div>
            <h3 className="mt-1 line-clamp-1 font-display text-[17px] font-semibold tracking-tight">
              {product.name}
            </h3>
            <p className="mt-0.5 line-clamp-1 text-xs text-ink-400">
              {product.category?.name}
              {product.wheelSize ? ` · ${product.wheelSize}` : ""}
              {product.material ? ` · ${product.material}` : ""}
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-[15px] font-bold">{formatINR(product.priceFrom)}</span>
              {product.compareAtPrice && product.compareAtPrice > product.priceFrom ? (
                <span className="text-xs text-ink-400 line-through">
                  {formatINR(product.compareAtPrice)}
                </span>
              ) : null}
            </div>
            <div className="mt-2 flex items-center gap-1.5">
              {Array.from(
                new Map(product.variants.filter((v) => v.isActive).map((v) => [v.color, v])).values(),
              )
                .slice(0, 4)
                .map((variant) => (
                  <span
                    key={variant.id}
                    className="h-2.5 w-2.5 rounded-full border border-ink/10"
                    style={{ backgroundColor: variant.colorHex || "#111827" }}
                    title={variant.color}
                  />
                ))}
              <span className="ml-1 text-[10px] text-ink-400">
                {product.variants.filter((v) => v.isActive).length}{" "}
                {product.variants.filter((v) => v.isActive).length === 1 ? "option" : "options"}
              </span>
            </div>
          </div>
        </Link>
      </article>
      <QuickView product={product} open={quickView} onClose={() => setQuickView(false)} />
    </>
  );
}
