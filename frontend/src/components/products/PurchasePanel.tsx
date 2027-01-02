"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Check,
  ChevronDown,
  CreditCard,
  GitCompareArrows,
  Heart,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from "lucide-react";
import type { Product } from "@/types";
import { api, apiMessage } from "@/lib/api";
import { cn, formatINR } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { StarRating } from "@/components/ui/StarRating";
import { useMe } from "@/hooks/useAuth";
import { useAddToCart } from "@/hooks/useCart";
import { useWishlist, useWishlistMutations } from "@/hooks/useWishlist";
import { useCompareStore } from "@/store/compare";
import { useUIStore } from "@/store/ui";

const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL"];

export function PurchasePanel({ product }: { product: Product }) {
  const inStockVariants = product.variants.filter((variant) => variant.isActive);
  const [variantId, setVariantId] = useState(
    inStockVariants.find((variant) => variant.inStock)?.id ?? inStockVariants[0]?.id ?? "",
  );
  const [quantity, setQuantity] = useState(1);
  const [postcode, setPostcode] = useState("");
  const [delivery, setDelivery] = useState<string | null>(null);
  const [showEmi, setShowEmi] = useState(true);
  const [emiTenure, setEmiTenure] = useState<3 | 6 | 9 | 12>(6);
  const [notifyContact, setNotifyContact] = useState("");
  const [notifying, setNotifying] = useState(false);
  const [notified, setNotified] = useState(false);

  const { data: user } = useMe();
  const { data: wishlist } = useWishlist();
  const { add: addWishlist, remove: removeWishlist } = useWishlistMutations();
  const compare = useCompareStore();
  const addToCart = useAddToCart();
  const openCart = useUIStore((state) => state.openCart);
  const router = useRouter();

  const variant = inStockVariants.find((item) => item.id === variantId);
  const saved = wishlist?.items.some((item) => item.product.id === product.id) ?? false;
  const inCompare = compare.items.some((item) => item.id === product.id);

  const sizes = useMemo(
    () =>
      Array.from(new Set(inStockVariants.map((item) => item.size))).sort((a, b) => {
        const aNum = Number(a.replace(/[^0-9.]/g, ""));
        const bNum = Number(b.replace(/[^0-9.]/g, ""));
        if (Number.isFinite(aNum) && Number.isFinite(bNum) && aNum !== bNum) return aNum - bNum;
        const aIndex = SIZE_ORDER.indexOf(a.toUpperCase());
        const bIndex = SIZE_ORDER.indexOf(b.toUpperCase());
        if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
        return a.localeCompare(b);
      }),
    [inStockVariants],
  );

  const price = variant?.price ?? product.priceFrom;
  const comparePrice = product.compareAtPrice;

  const requireAuth = (next: string) => {
    toast.error("Please sign in to continue");
    router.push(`/account/login?next=${encodeURIComponent(next)}`);
  };

  const add = async (goToCheckout = false) => {
    if (!variant) return;
    if (!variant.inStock) {
      toast.error("This variant is out of stock");
      return;
    }
    if (!user) return requireAuth(goToCheckout ? "/checkout" : `/products/${product.slug}`);
    try {
      await addToCart.mutateAsync({ variantId: variant.id, quantity });
      toast.success("Added to your cart");
      if (goToCheckout) router.push("/checkout");
      else openCart();
    } catch (error) {
      toast.error(apiMessage(error));
    }
  };

  const toggleWishlist = () => {
    if (!user) return requireAuth(`/products/${product.slug}`);
    if (saved) {
      removeWishlist.mutate(product.id, { onSuccess: () => toast.success("Removed from wishlist") });
    } else {
      addWishlist.mutate(product.id, { onSuccess: () => toast.success("Saved to wishlist") });
    }
  };

  const toggleCompare = () => {
    if (inCompare) {
      compare.remove(product.id);
      toast.success("Removed from comparison");
    } else {
      const result = compare.add(product);
      if (result.ok) toast.success(result.message);
      else toast.error(result.message);
    }
  };

  const handleStockAlert = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!notifyContact.trim()) {
      toast.error("Enter your email or phone number");
      return;
    }
    setNotifying(true);
    try {
      await api("/products/stock-alert", {
        method: "POST",
        body: JSON.stringify({
          productName: product.name,
          productSlug: product.slug,
          variantLabel: variant ? `${variant.size} · ${variant.color}` : "Standard",
          contact: notifyContact.trim(),
        }),
      });
      setNotified(true);
      toast.success("We'll notify you when this variant is back in stock");
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setNotifying(false);
    }
  };

  const checkDelivery = (event: React.FormEvent) => {
    event.preventDefault();
    const pin = postcode.trim();
    if (!/^[0-9]{6}$/.test(pin)) {
      setDelivery("Enter a valid 6-digit Indian PIN code to check delivery.");
      return;
    }
    if (pin.startsWith("642")) {
      setDelivery(
        `Pollachi local PIN ${pin}: Free Ready-to-Ride Store Pickup today, or Local Ready-to-Ride Delivery in 1–2 days.`,
      );
      return;
    }
    const days = pin.startsWith("6") ? 3 : 5;
    const estimated = new Date();
    estimated.setDate(estimated.getDate() + days);
    setDelivery(
      `PIN ${pin}: Estimated ${days === 3 ? "Tamil Nadu" : "pan-India"} courier arrival by ${estimated.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
      })} (85% semi-assembled bike box).`,
    );
  };

  return (
    <div id="buy">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="neutral">{product.brand}</Badge>
        {product.isNewArrival ? <Badge tone="lime">New arrival</Badge> : null}
        {product.isBestseller ? <Badge tone="dark">Bestseller</Badge> : null}
      </div>

      <h1 className="mt-3 font-display text-3xl font-semibold leading-[1.05] tracking-tight sm:text-4xl">
        {product.name}
      </h1>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <StarRating value={product.rating} count={product.reviewCount} size="md" />
        <a href="#reviews" className="text-xs font-medium text-ink-500 underline-offset-2 hover:underline">
          Read reviews
        </a>
        <span className="text-xs text-ink-300">·</span>
        <span className={cn("text-xs font-semibold", product.inStock ? "text-emerald-700" : "text-rose-600")}>
          {product.inStock ? "In stock, ready to ship" : "Out of stock"}
        </span>
      </div>

      <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-600">{product.shortDescription}</p>

      <div className="mt-5 flex flex-wrap items-baseline gap-3">
        <span className="font-display text-3xl font-semibold tracking-tight">{formatINR(price)}</span>
        {comparePrice && comparePrice > price ? (
          <>
            <span className="text-sm text-ink-400 line-through">{formatINR(comparePrice)}</span>
            <Badge tone="flame">Save {formatINR(comparePrice - price)}</Badge>
          </>
        ) : null}
      </div>
      <p className="mt-1 text-[11px] text-ink-400">
        MRP inclusive of {product.gstRate ?? 5}% GST (HSN {product.hsnCode || "87120010"}). Free
        ready-to-ride pickup in Pollachi.
      </p>

      {price >= 5000 ? (
        <div className="mt-3 rounded-2xl border border-ink/10 bg-paper p-3.5">
          <button
            type="button"
            onClick={() => setShowEmi((prev) => !prev)}
            className="flex w-full items-center justify-between text-left text-xs font-semibold text-ink"
          >
            <span className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-ruby" />
              EMI from {formatINR(Math.round(price / 12))}/mo ·{" "}
              <span className="text-ruby">{formatINR(Math.round(price / emiTenure))}/mo ({emiTenure}m)</span>
            </span>
            <ChevronDown className={cn("h-4 w-4 transition-transform", showEmi && "rotate-180")} />
          </button>
          {showEmi ? (
            <div className="mt-2.5 border-t border-ink/10 pt-2.5">
              <div className="grid grid-cols-2 gap-2 text-[11px] text-ink-600 sm:grid-cols-4">
                {([3, 6, 9, 12] as const).map((months) => {
                  const selected = emiTenure === months;
                  return (
                    <button
                      key={months}
                      type="button"
                      onClick={() => setEmiTenure(months)}
                      className={cn(
                        "rounded-xl border p-2 text-center transition",
                        selected
                          ? "border-ink bg-ink text-paper"
                          : "border-ink/10 bg-white hover:border-ink/40",
                      )}
                    >
                      <p className="font-bold">{months} mo</p>
                      <p>{formatINR(Math.round(price / months))}/mo</p>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-[11px] text-ink-400">
                Estimated {emiTenure} monthly installments of {formatINR(Math.round(price / emiTenure))}{" "}
                (total {formatINR(price)}). Figures are estimates; final EMI terms depend on your
                bank at checkout.
              </p>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="mt-6">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-[13px] font-semibold">Frame size</p>
          <span className="text-[11px] text-ink-400">{variant?.color}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {sizes.map((size) => {
            const sizeVariants = inStockVariants.filter((item) => item.size === size);
            const selected = variant?.size === size;
            const available = sizeVariants.some((item) => item.inStock);
            return (
              <button
                key={size}
                onClick={() => {
                  const candidate =
                    sizeVariants.find((item) => item.color === variant?.color && item.inStock) ??
                    sizeVariants.find((item) => item.inStock) ??
                    sizeVariants[0];
                  if (candidate) {
                    setVariantId(candidate.id);
                    setQuantity(1);
                  }
                }}
                className={cn(
                  "min-w-14 rounded-xl border px-4 py-2.5 text-sm font-semibold transition",
                  selected ? "border-ink bg-ink text-paper" : "border-ink/15 bg-white hover:border-ink",
                  !available && "text-ink-300",
                )}
                title={available ? undefined : "Out of stock"}
              >
                {size}
              </button>
            );
          })}
        </div>

        {variant ? (
          <div className="mt-4">
            <p className="mb-2 text-[13px] font-semibold">Colour</p>
            <div className="flex flex-wrap gap-2">
              {inStockVariants
                .filter((item) => item.size === variant.size)
                .map((option) => (
                  <button
                    key={option.id}
                    onClick={() => setVariantId(option.id)}
                    disabled={!option.inStock}
                    className={cn(
                      "flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition",
                      option.id === variant.id ? "border-ink bg-white" : "border-ink/15 hover:border-ink",
                      !option.inStock && "opacity-40",
                    )}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-ink/10"
                      style={{ backgroundColor: option.colorHex || "#111827" }}
                    />
                    {option.color}
                    {!option.inStock ? " (sold out)" : ""}
                  </button>
                ))}
            </div>
          </div>
        ) : null}

        {variant ? (
          <p
            className={cn(
              "mt-3 text-xs font-medium",
              variant.stock <= 0
                ? "text-rose-600"
                : variant.stock <= 3
                  ? "text-amber-700"
                  : "text-emerald-700",
            )}
          >
            {variant.stock <= 0
              ? "This size and colour is sold out"
              : variant.stock <= 3
                ? `Only ${variant.stock} left in this variant`
                : "In stock"}
          </p>
        ) : null}
        {variant && variant.stock <= 0 ? (
          <div className="mt-3 rounded-2xl border border-rose-200 bg-rose-50/70 p-3.5">
            <p className="text-xs font-semibold text-rose-800">
              Notify Me When Available ({variant.size} · {variant.color})
            </p>
            {notified ? (
              <p className="mt-1.5 text-xs text-emerald-700">
                Alert saved for <strong>{notifyContact}</strong>. We will message you once this
                variant is restocked.
              </p>
            ) : (
              <form onSubmit={handleStockAlert} className="mt-2 flex gap-2">
                <input
                  value={notifyContact}
                  onChange={(e) => setNotifyContact(e.target.value)}
                  placeholder="Email or 10-digit phone"
                  className="h-9 w-full rounded-lg border border-rose-200 bg-white px-3 text-xs outline-none focus:border-ink"
                  aria-label="Email or phone for back-in-stock alert"
                />
                <Button type="submit" size="sm" loading={notifying} className="shrink-0">
                  Notify me
                </Button>
              </form>
            )}
          </div>
        ) : null}
      </div>

      <div className="mt-5 flex items-stretch gap-2.5">
        <div className="flex items-center rounded-full border border-ink/15 bg-white">
          <button
            onClick={() => setQuantity((value) => Math.max(1, value - 1))}
            className="p-3"
            aria-label="Decrease quantity"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="min-w-7 text-center text-sm font-semibold">{quantity}</span>
          <button
            onClick={() => setQuantity((value) => Math.min(variant?.stock ?? 1, value + 1))}
            className="p-3"
            aria-label="Increase quantity"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
        <Button
          onClick={() => add(false)}
          disabled={!variant?.inStock || addToCart.isPending}
          loading={addToCart.isPending}
          className="flex-1"
          size="lg"
        >
          <ShoppingBag className="h-4 w-4" /> Add to cart
        </Button>
      </div>
      <Button
        variant="lime"
        size="lg"
        className="mt-2.5 w-full"
        onClick={() => add(true)}
        disabled={!variant?.inStock || addToCart.isPending}
      >
        Buy now
      </Button>

      <div className="mt-3 flex items-center gap-2">
        <button
          onClick={toggleWishlist}
          className={cn(
            "flex h-10 flex-1 items-center justify-center gap-2 rounded-full border border-ink/15 text-xs font-semibold transition hover:border-ink",
            saved && "border-flame/30 bg-flame/5 text-flame",
          )}
        >
          <Heart className={cn("h-4 w-4", saved && "fill-current")} />
          {saved ? "Saved" : "Wishlist"}
        </button>
        <button
          onClick={toggleCompare}
          className={cn(
            "flex h-10 flex-1 items-center justify-center gap-2 rounded-full border border-ink/15 text-xs font-semibold transition hover:border-ink",
            inCompare && "border-ink bg-ink text-paper",
          )}
        >
          <GitCompareArrows className="h-4 w-4" />
          {inCompare ? "Comparing" : "Compare"}
        </button>
      </div>

      <div className="mt-6 space-y-3 rounded-2xl border border-ink/10 bg-white/70 p-4 text-xs text-ink-600">
        <p className="flex items-center gap-2">
          <Truck className="h-4 w-4 text-ink-400" />
          Free standard shipping over ₹1,499 · dispatch in 1–2 working days
        </p>
        <p className="flex items-center gap-2">
          <RotateCcw className="h-4 w-4 text-ink-400" />
          30-day returns on unused bicycles in original packaging
        </p>
        <p className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-ink-400" />
          Workshop assembled and safety checked before dispatch
        </p>
        <form onSubmit={checkDelivery} className="flex gap-2 pt-1">
          <input
            value={postcode}
            onChange={(event) => setPostcode(event.target.value)}
            placeholder="Postal code"
            inputMode="numeric"
            className="h-9 w-full rounded-lg border border-ink/15 bg-white px-3 text-xs outline-none focus:border-ink"
            aria-label="Postal code for delivery estimate"
          />
          <button type="submit" className="shrink-0 rounded-lg bg-ink px-3 text-xs font-semibold text-paper">
            Check
          </button>
        </form>
        {delivery ? (
          <p className="flex items-start gap-1.5 text-[11px] text-emerald-700">
            <Check className="mt-0.5 h-3 w-3 shrink-0" /> {delivery}
          </p>
        ) : null}
      </div>
    </div>
  );
}
