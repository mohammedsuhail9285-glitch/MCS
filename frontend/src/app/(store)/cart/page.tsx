"use client";

import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import { ArrowRight, Minus, Plus, ShieldCheck, ShoppingBag, Trash2, Truck } from "lucide-react";
import { useCart, useRemoveCartItem, useUpdateCartItem } from "@/hooks/useCart";
import { useMe } from "@/hooks/useAuth";
import { apiMessage } from "@/lib/api";
import { formatINR } from "@/lib/utils";
import { EmptyState, Skeleton } from "@/components/ui/States";

const FREE_SHIPPING = 4999;

export default function CartPage() {
  const { data: user, isLoading: userLoading } = useMe();
  const { data: cart, isLoading } = useCart();
  const update = useUpdateCartItem();
  const remove = useRemoveCartItem();

  const handleUpdate = async (itemId: string, quantity: number) => {
    try {
      await update.mutateAsync({ itemId, quantity });
    } catch (error) {
      toast.error(apiMessage(error));
    }
  };

  const handleRemove = async (itemId: string) => {
    try {
      await remove.mutateAsync(itemId);
      toast.success("Item removed");
    } catch (error) {
      toast.error(apiMessage(error));
    }
  };

  if (userLoading) {
    return (
      <div className="container-x py-12">
        <Skeleton className="h-10 w-56" />
        <div className="mt-8 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <Skeleton className="h-80 w-full rounded-3xl" />
          <Skeleton className="h-64 w-full rounded-3xl" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container-x py-16">
        <EmptyState
          icon={<ShoppingBag className="h-10 w-10" />}
          title="Sign in to view your cart"
          description="Your cart is stored securely with your account, so it follows you across devices."
          action={
            <Link href="/account/login?next=/cart" className="btn-primary">
              Sign in <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />
      </div>
    );
  }

  const items = cart?.items ?? [];
  const subtotal = cart?.subtotal ?? 0;
  const remaining = Math.max(0, FREE_SHIPPING - subtotal);
  const progress = Math.min(100, (subtotal / FREE_SHIPPING) * 100);

  return (
    <div className="container-x py-8 lg:py-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Your selection</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            Shopping cart
          </h1>
        </div>
        <Link href="/products" className="text-sm font-semibold text-ink-500 hover:text-ink">
          Continue shopping
        </Link>
      </div>

      {isLoading ? (
        <div className="mt-8 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <div className="space-y-4">
            {[0, 1].map((key) => (
              <Skeleton key={key} className="h-36 w-full rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-64 w-full rounded-3xl" />
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={<ShoppingBag className="h-10 w-10" />}
            title="Your cart is empty"
            description="Explore the collection and add a bicycle that suits your ride."
            action={
              <Link href="/products" className="btn-primary">
                Browse bicycles <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <div className="rounded-2xl border border-ink/10 bg-white/70 p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-medium text-ink-600">
                  <Truck className="h-4 w-4" />
                  {remaining > 0
                    ? `Add ${formatINR(remaining)} more for free shipping`
                    : "You have unlocked free standard shipping"}
                </span>
                <span className="text-ink-400">{Math.round(progress)}%</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink/[0.07]">
                <div className="h-full rounded-full bg-lime-500 transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>

            <ul className="mt-4 divide-y divide-ink/10 rounded-3xl border border-ink/10 bg-white">
              {items.map((item) => (
                <li key={item.id} className="flex gap-4 p-4 sm:p-5">
                  <Link
                    href={`/products/${item.product.slug}`}
                    className="relative h-24 w-28 shrink-0 overflow-hidden rounded-xl bg-paper sm:h-28 sm:w-32"
                  >
                    {item.product.image ? (
                      <Image src={item.product.image} alt={item.product.name} fill sizes="128px" className="object-cover" />
                    ) : null}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-400">
                          {item.product.category?.name}
                        </p>
                        <Link
                          href={`/products/${item.product.slug}`}
                          className="mt-0.5 block truncate text-sm font-semibold hover:underline sm:text-base"
                        >
                          {item.product.name}
                        </Link>
                        <p className="mt-0.5 text-xs text-ink-400">
                          {item.variant.size} · {item.variant.color} · SKU {item.variant.sku}
                        </p>
                        {!item.available ? (
                          <p className="mt-1 text-[11px] font-medium text-rose-600">
                            No longer available — please remove
                          </p>
                        ) : item.stock <= 3 ? (
                          <p className="mt-1 text-[11px] font-medium text-amber-700">
                            Only {item.stock} left
                          </p>
                        ) : null}
                      </div>
                      <button
                        onClick={() => handleRemove(item.id)}
                        disabled={remove.isPending}
                        className="rounded-full p-2 text-ink-400 transition hover:bg-ink/[0.06] hover:text-rose-600"
                        aria-label={`Remove ${item.product.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
                      <div className="flex items-center rounded-full border border-ink/15 bg-white">
                        <button
                          onClick={() => handleUpdate(item.id, Math.max(1, item.quantity - 1))}
                          disabled={update.isPending || item.quantity <= 1}
                          className="p-2 disabled:opacity-30"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-7 text-center text-sm font-semibold">{item.quantity}</span>
                        <button
                          onClick={() => handleUpdate(item.id, Math.min(item.stock, item.quantity + 1))}
                          disabled={update.isPending || item.quantity >= item.stock}
                          className="p-2 disabled:opacity-30"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="text-right">
                        <p className="text-base font-semibold">{formatINR(item.lineTotal)}</p>
                        <p className="text-[11px] text-ink-400">{formatINR(item.unitPrice)} each</p>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <aside className="lg:sticky lg:top-24">
            <div className="rounded-3xl border border-ink/10 bg-white p-5">
              <h2 className="font-display text-xl font-semibold">Order summary</h2>
              <dl className="mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-ink-500">Subtotal ({cart?.itemCount} items)</dt>
                  <dd className="font-medium">{formatINR(subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-500">Shipping</dt>
                  <dd className="font-medium">{subtotal >= FREE_SHIPPING ? "Free" : formatINR(499)}</dd>
                </div>
                <div className="flex justify-between border-t border-ink/10 pt-2.5">
                  <dt className="font-semibold">Estimated total</dt>
                  <dd className="font-display text-xl font-semibold">
                    {formatINR(subtotal + (subtotal >= FREE_SHIPPING ? 0 : 499))}
                  </dd>
                </div>
              </dl>
              <Link
                href="/checkout"
                aria-disabled={items.some((item) => !item.available)}
                className={`mt-5 flex h-12 w-full items-center justify-center rounded-full bg-ink text-sm font-semibold text-paper transition hover:bg-ink-800 ${
                  items.some((item) => !item.available) ? "pointer-events-none opacity-50" : ""
                }`}
              >
                Proceed to checkout
              </Link>
              <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-ink-400">
                <ShieldCheck className="h-3.5 w-3.5" /> Prices and stock verified at checkout
              </p>
              <div className="mt-4 border-t border-ink/10 pt-4">
                <p className="text-[11px] text-ink-400">Have a coupon? Apply it at checkout.</p>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
