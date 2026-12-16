"use client";

import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import { ArrowRight, Heart, ShoppingBag, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useWishlist, useWishlistMutations } from "@/hooks/useWishlist";
import { useMe } from "@/hooks/useAuth";
import { useAddToCart } from "@/hooks/useCart";
import { api, apiMessage } from "@/lib/api";
import { formatINR } from "@/lib/utils";
import { EmptyState, Skeleton } from "@/components/ui/States";
import { Button } from "@/components/ui/Button";
import { StarRating } from "@/components/ui/StarRating";

export default function WishlistPage() {
  const { data: user, isLoading: userLoading } = useMe();
  const { data: wishlist, isLoading } = useWishlist();
  const { remove } = useWishlistMutations();
  const addToCart = useAddToCart();
  const queryClient = useQueryClient();

  const moveToCart = async (productId: string, variantId: string) => {
    try {
      await api(`/wishlist/items/${productId}/move-to-cart`, {
        method: "POST",
        body: JSON.stringify({ variantId, quantity: 1 }),
      });
      toast.success("Moved to your cart");
      queryClient.invalidateQueries({ queryKey: ["wishlist"] });
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    } catch (error) {
      toast.error(apiMessage(error));
    }
  };

  if (userLoading || isLoading) {
    return (
      <div className="container-x py-12">
        <Skeleton className="h-10 w-48" />
        <div className="mt-8 grid grid-cols-2 gap-6 lg:grid-cols-3">
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} className="h-80 rounded-3xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container-x py-16">
        <EmptyState
          icon={<Heart className="h-10 w-10" />}
          title="Sign in to see your wishlist"
          description="Save bicycles you love and come back to them whenever you are ready."
          action={
            <Link href="/account/login?next=/wishlist" className="btn-primary">
              Sign in <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />
      </div>
    );
  }

  const items = wishlist?.items ?? [];

  return (
    <div className="container-x py-8 lg:py-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Saved for later</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Wishlist</h1>
          <p className="mt-1 text-sm text-ink-400">
            {items.length} bicycle{items.length === 1 ? "" : "s"} saved
          </p>
        </div>
        <Link href="/products" className="text-sm font-semibold text-ink-500 hover:text-ink">
          Continue shopping
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={<Heart className="h-10 w-10" />}
            title="Nothing saved yet"
            description="Tap the heart on any bicycle to keep it here while you decide."
            action={
              <Link href="/products" className="btn-primary">
                Browse bicycles <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(({ id, product }) => {
            const variant = product.variants.find((item) => item.inStock);
            return (
              <article key={id} className="overflow-hidden rounded-3xl border border-ink/10 bg-white">
                <Link href={`/products/${product.slug}`} className="relative block aspect-[4/3] bg-paper">
                  {product.images[0] ? (
                    <Image
                      src={product.images[0].url}
                      alt={product.name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover"
                    />
                  ) : null}
                  <button
                    onClick={(event) => {
                      event.preventDefault();
                      remove.mutate(product.id, {
                        onSuccess: () => toast.success("Removed from wishlist"),
                      });
                    }}
                    className="absolute right-3 top-3 rounded-full bg-white/90 p-2 text-ink-400 backdrop-blur transition hover:text-rose-600"
                    aria-label="Remove from wishlist"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </Link>
                <div className="p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-400">
                      {product.brand}
                    </p>
                    <StarRating value={product.rating} count={product.reviewCount} />
                  </div>
                  <Link
                    href={`/products/${product.slug}`}
                    className="mt-1 block font-display text-lg font-semibold tracking-tight hover:underline"
                  >
                    {product.name}
                  </Link>
                  <p className="mt-1 text-sm font-bold">{formatINR(product.priceFrom)}</p>
                  <div className="mt-3 flex gap-2">
                    <Button
                      size="sm"
                      className="flex-1"
                      disabled={!variant || addToCart.isPending}
                      loading={addToCart.isPending}
                      onClick={() => {
                        if (!variant) return;
                        if (product.variants.length <= 1) {
                          addToCart.mutate(
                            { variantId: variant.id, quantity: 1 },
                            {
                              onSuccess: () => toast.success("Added to cart"),
                              onError: (error) => toast.error(apiMessage(error)),
                            },
                          );
                        } else {
                          moveToCart(product.id, variant.id);
                        }
                      }}
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      {variant ? "Move to cart" : "Out of stock"}
                    </Button>
                    <Link
                      href={`/products/${product.slug}`}
                      className="flex h-9 items-center justify-center rounded-full border border-ink/15 px-3 text-xs font-semibold hover:border-ink"
                    >
                      View
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
