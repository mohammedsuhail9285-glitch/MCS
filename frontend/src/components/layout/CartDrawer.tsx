"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect } from "react";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useUIStore } from "@/store/ui";
import { useCart, useRemoveCartItem, useUpdateCartItem } from "@/hooks/useCart";
import { useMe } from "@/hooks/useAuth";
import { formatINR } from "@/lib/utils";
import { CartGearAdvisor } from "@/components/ai/CartGearAdvisor";

export function CartDrawer() {
  const { cartOpen, closeCart } = useUIStore();
  const { data: user } = useMe();
  const { data: cart, isLoading } = useCart();
  const update = useUpdateCartItem();
  const remove = useRemoveCartItem();

  useEffect(() => {
    if (!cartOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeCart();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [cartOpen, closeCart]);

  return (
    <div className={cartOpen ? "fixed inset-0 z-[85]" : "pointer-events-none fixed inset-0 z-[85]"}>
      <div
        className={`absolute inset-0 bg-ink/50 backdrop-blur-sm transition-opacity ${
          cartOpen ? "opacity-100" : "opacity-0"
        }`}
        onClick={closeCart}
        aria-hidden="true"
      />
      <div
        className={`absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-paper shadow-lift transition-transform duration-300 ${
          cartOpen ? "translate-x-0" : "translate-x-full"
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
      >
        <div className="flex items-center justify-between border-b border-ink/10 px-5 py-4">
          <div>
            <p className="font-display text-xl font-semibold tracking-tight">Your cart</p>
            <p className="text-xs text-ink-400">
              {cart?.itemCount ?? 0} item{(cart?.itemCount ?? 0) === 1 ? "" : "s"}
            </p>
          </div>
          <button
            onClick={closeCart}
            className="rounded-full p-2 hover:bg-ink/[0.06]"
            aria-label="Close cart"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!user ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <span className="rounded-full bg-white p-4">
              <ShoppingBag className="h-7 w-7 text-ink-400" />
            </span>
            <h3 className="mt-4 font-display text-xl font-semibold">Sign in to see your cart</h3>
            <p className="mt-2 text-sm text-ink-500">
              Your cart is saved to your account so you can pick up where you left off.
            </p>
            <Link href="/account/login?next=/cart" onClick={closeCart} className="btn-primary mt-6">
              Sign in <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : isLoading ? (
          <div className="flex-1 space-y-4 p-5">
            {[0, 1].map((key) => (
              <div key={key} className="flex gap-3">
                <div className="h-24 w-28 animate-pulse rounded-xl bg-ink/[0.06]" />
                <div className="flex-1 space-y-2 py-2">
                  <div className="h-4 w-3/4 animate-pulse rounded bg-ink/[0.06]" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-ink/[0.06]" />
                  <div className="h-4 w-20 animate-pulse rounded bg-ink/[0.06]" />
                </div>
              </div>
            ))}
          </div>
        ) : cart && cart.items.length > 0 ? (
          <>
            <div className="flex-1 overflow-y-auto px-5 py-4">
              <ul className="space-y-5">
                {cart.items.map((item) => (
                  <li key={item.id} className="flex gap-3">
                    <Link
                      href={`/products/${item.product.slug}`}
                      onClick={closeCart}
                      className="relative h-24 w-28 shrink-0 overflow-hidden rounded-xl bg-white"
                    >
                      {item.product.image ? (
                        <Image
                          src={item.product.image}
                          alt={item.product.name}
                          fill
                          sizes="112px"
                          className="object-cover"
                        />
                      ) : null}
                    </Link>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            href={`/products/${item.product.slug}`}
                            onClick={closeCart}
                            className="block truncate text-sm font-semibold hover:underline"
                          >
                            {item.product.name}
                          </Link>
                          <p className="mt-0.5 text-xs text-ink-400">
                            {item.variant.size} · {item.variant.color}
                          </p>
                        </div>
                        <button
                          onClick={() => remove.mutate(item.id)}
                          disabled={remove.isPending}
                          className="rounded-full p-1.5 text-ink-400 hover:bg-ink/[0.06] hover:text-ink"
                          aria-label={`Remove ${item.product.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="flex items-center rounded-full border border-ink/15 bg-white">
                          <button
                            onClick={() =>
                              update.mutate({ itemId: item.id, quantity: Math.max(1, item.quantity - 1) })
                            }
                            disabled={update.isPending || item.quantity <= 1}
                            className="p-1.5 disabled:opacity-30"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="min-w-6 text-center text-xs font-semibold">{item.quantity}</span>
                          <button
                            onClick={() =>
                              update.mutate({ itemId: item.id, quantity: Math.min(item.stock, item.quantity + 1) })
                            }
                            disabled={update.isPending || item.quantity >= item.stock}
                            className="p-1.5 disabled:opacity-30"
                            aria-label="Increase quantity"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <span className="text-sm font-semibold">{formatINR(item.lineTotal)}</span>
                      </div>
                      {!item.available ? (
                        <p className="mt-1 text-[11px] font-medium text-rose-600">
                          Unavailable — remove to continue
                        </p>
                      ) : item.stock <= 3 ? (
                        <p className="mt-1 text-[11px] text-amber-700">Only {item.stock} left</p>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
              <CartGearAdvisor
                productIds={cart.items.map((item) => item.product.id)}
                onNavigate={closeCart}
              />
            </div>

            <div className="border-t border-ink/10 bg-white/70 px-5 py-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-ink-500">Subtotal</span>
                <span className="font-display text-xl font-semibold">{formatINR(cart.subtotal)}</span>
              </div>
              <p className="mt-1 text-[11px] text-ink-400">
                Shipping and coupons are calculated at checkout.
              </p>
              <Link href="/checkout" onClick={closeCart} className="btn-primary mt-4 w-full">
                Checkout <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/cart"
                onClick={closeCart}
                className="mt-2 block w-full rounded-full border border-ink/15 py-2.5 text-center text-sm font-semibold hover:border-ink"
              >
                View cart
              </Link>
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <span className="rounded-full bg-white p-4">
              <ShoppingBag className="h-7 w-7 text-ink-400" />
            </span>
            <h3 className="mt-4 font-display text-xl font-semibold">Your cart is empty</h3>
            <p className="mt-2 text-sm text-ink-500">Find a bicycle that fits the way you ride.</p>
            <Link href="/products" onClick={closeCart} className="btn-primary mt-6">
              Browse bicycles <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
