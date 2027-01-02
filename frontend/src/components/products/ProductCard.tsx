"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { GitCompareArrows, Heart } from "lucide-react";
import type { Product } from "@/types";
import { cn, formatINR } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { StarRating } from "@/components/ui/StarRating";
import { useWishlist, useWishlistMutations } from "@/hooks/useWishlist";
import { useMe } from "@/hooks/useAuth";
import { useAddToCart } from "@/hooks/useCart";
import { useUIStore } from "@/store/ui";
import { useCompareStore } from "@/store/compare";

export function ProductCard({
  product,
  priority = false,
  className,
}: {
  product: Product;
  priority?: boolean;
  className?: string;
}) {
  const router = useRouter();
  const { data: user } = useMe();
  const { data: wishlist } = useWishlist();
  const { add, remove } = useWishlistMutations();
  const addToCart = useAddToCart();
  const { openCart } = useUIStore();
  const compare = useCompareStore();
  const [adding, setAdding] = useState(false);

  const saved = wishlist?.items.some((item) => item.product.id === product.id) ?? false;
  const inCompare = compare.items.some((item) => item.id === product.id);
  const primary = product.images[0]?.url;
  const onSale = Boolean(product.compareAtPrice && product.compareAtPrice > product.priceFrom);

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

  const activeInStockVariants = product.variants.filter((item) => item.isActive && item.inStock);
  const hasMultipleVariants = activeInStockVariants.length > 1;

  const handleAddToCart = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (hasMultipleVariants) {
      toast.message("Select your preferred frame size & color");
      router.push(`/products/${product.slug}#buy`);
      return;
    }
    if (!user) {
      toast.error("Sign in to add items to your cart");
      router.push("/account/login?next=/cart");
      return;
    }
    const variant =
      activeInStockVariants[0] ??
      product.variants.find((item) => item.isActive);
    if (!variant) {
      toast.error("This product is out of stock");
      return;
    }
    setAdding(true);
    addToCart.mutate(
      { variantId: variant.id, quantity: 1 },
      {
        onSuccess: () => {
          setAdding(false);
          toast.success("Added to cart");
          openCart();
        },
        onError: (error) => {
          setAdding(false);
          toast.error(error.message || "Could not add to cart");
        },
      },
    );
  };

  return (
    <article className={cn("group relative flex h-full flex-col", className)}>
      <Link
        href={`/products/${product.slug}`}
        className="flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2"
      >
        <div className="relative aspect-square overflow-hidden border border-black/10 bg-white">
          {primary ? (
            <Image
              src={primary}
              alt={product.images[0]?.altText || product.name}
              fill
              priority={priority}
              sizes="(max-width: 640px) 72vw, (max-width: 1024px) 45vw, 24vw"
              className="object-contain p-3 transition duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-gray-400">
              No image
            </div>
          )}

          <div className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5">
            {product.discountPercent > 0 ? (
              <Badge tone="flame">{product.discountPercent}% off</Badge>
            ) : null}
            {product.isNewArrival ? <Badge tone="lime">New</Badge> : null}
            {product.isBestseller && !product.isNewArrival ? (
              <Badge tone="dark">Bestseller</Badge>
            ) : null}
          </div>

          <div className="absolute right-2.5 top-2.5 flex flex-col items-end gap-1.5">
            <button
              onClick={toggleWishlist}
              aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
              aria-pressed={saved}
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-ink shadow-sm backdrop-blur transition hover:bg-white",
                saved && "text-ruby",
              )}
            >
              <Heart className={cn("h-4 w-4", saved && "fill-current")} />
            </button>
            <button
              onClick={toggleCompare}
              aria-label={inCompare ? "Remove from comparison" : "Add to comparison"}
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-ink shadow-sm backdrop-blur transition hover:bg-white",
                inCompare && "bg-black text-white",
              )}
            >
              <GitCompareArrows className="h-4 w-4" />
            </button>
          </div>

          {!product.inStock ? (
            <div className="absolute inset-0 flex items-center justify-center bg-white/60 backdrop-blur-[1px]">
              <span className="bg-black px-4 py-2 text-xs font-bold uppercase tracking-wider text-white">
                Out of stock
              </span>
            </div>
          ) : null}
        </div>

        <div className="mt-2.5 flex flex-1 flex-col">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">
            {product.brand}
          </p>
          <h3 className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm font-medium leading-snug text-ink">
            {product.name}
          </h3>
          <div className="mt-auto pt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span
              className={cn("text-[15px] font-bold", onSale ? "text-ruby" : "text-ink")}
            >
              {formatINR(product.priceFrom)}
            </span>
            {onSale ? (
              <span className="text-xs text-gray-400 line-through">
                {formatINR(product.compareAtPrice as number)}
              </span>
            ) : null}
          </div>
          <div className="mt-1 flex items-center gap-1.5">
            <StarRating value={product.rating} count={product.reviewCount} />
          </div>
        </div>
      </Link>

      <button
        onClick={handleAddToCart}
        disabled={adding || !product.inStock}
        className="mt-2.5 h-10 w-full shrink-0 bg-black text-xs font-bold uppercase tracking-wider text-white transition hover:bg-ruby disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500"
      >
        {adding
          ? "Adding…"
          : !product.inStock
            ? "Out Of Stock"
            : hasMultipleVariants
              ? "Select Options"
              : "Add To Cart"}
      </button>
    </article>
  );
}
