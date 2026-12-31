"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Award, Gift, Sparkles, Wrench } from "lucide-react";
import { apiWithMeta } from "@/lib/api";
import { useMe } from "@/hooks/useAuth";
import type { Order } from "@/types";
import { formatINR } from "@/lib/utils";
import { STORE_CONFIG } from "@/config/store";

const tiers = [
  {
    name: "Rider",
    range: "0 – 499 pts",
    perks: ["1 pt per ₹100 spent", "Early access to seasonal sales", "Birthday ride voucher"],
  },
  {
    name: "Pacer",
    range: "500 – 1,999 pts",
    perks: ["1.25x points on components & apparel", "1 free Essential Tune-Up per year", "Priority workshop booking"],
  },
  {
    name: "Peloton",
    range: "2,000+ pts",
    perks: ["1.5x points on all orders", "Free Express Shipping", "Complimentary annual Bike Fit check"],
  },
];

export default function RewardsPage() {
  const { data: user } = useMe();
  const { data: ordersRes } = useQuery({
    queryKey: ["orders", "rewards"],
    queryFn: () => apiWithMeta<Order[]>("/orders?limit=50"),
    enabled: Boolean(user),
  });

  const totalSpent = (ordersRes?.data ?? [])
    .filter((o) => o.status !== "CANCELLED" && o.status !== "REFUNDED")
    .reduce((sum, o) => sum + Number(o.total || 0), 0);
  const points = Math.floor(totalSpent / 100);
  const currentTier = points >= 2000 ? "Peloton" : points >= 500 ? "Pacer" : "Rider";

  return (
    <div className="container-x py-10 lg:py-16">
      <div className="rounded-3xl bg-ink p-8 text-paper sm:p-12">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-lime">
              {STORE_CONFIG.storeName} Insider Rewards
            </p>
            <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
              Earn points on every kilometre &amp; upgrade.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-paper/70">
              Join Insider Rewards for free. Earn 1 point for every ₹100 spent on bicycles, gear,
              apparel, and workshop services — redeemable for instant savings on your next order.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {user ? (
                <Link href="/products" className="btn-lime">
                  Shop &amp; earn points <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <Link href="/account/register" className="btn-lime">
                  Join Insider Rewards <ArrowRight className="h-4 w-4" />
                </Link>
              )}
              <Link
                href="/services"
                className="btn h-11 rounded-md border border-white/25 px-6 text-sm text-paper hover:bg-white/10"
              >
                Explore workshop perks
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-white/15 bg-white/5 p-6 backdrop-blur-sm">
            {user ? (
              <>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-lime">
                  Your Insider Balance
                </p>
                <p className="mt-2 font-display text-4xl font-bold">{points} pts</p>
                <p className="mt-1 text-xs text-paper/70">
                  Tier: <strong className="text-white">{currentTier}</strong> · Lifetime spend{" "}
                  {formatINR(totalSpent)}
                </p>
                <p className="mt-4 text-xs text-paper/60">
                  Redeem value: <strong className="text-white">{formatINR(points)}</strong> toward
                  eligible accessories or use code <code className="rounded bg-white/10 px-1.5 py-0.5 text-lime">WELCOME10</code> at checkout.
                </p>
              </>
            ) : (
              <>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-lime">
                  Member Benefits
                </p>
                <ul className="mt-3 space-y-2.5 text-sm text-paper/80">
                  <li className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-lime" /> 100 bonus points on sign-up
                  </li>
                  <li className="flex items-center gap-2">
                    <Gift className="h-4 w-4 text-lime" /> Exclusive member-only drops &amp; coupons
                  </li>
                  <li className="flex items-center gap-2">
                    <Wrench className="h-4 w-4 text-lime" /> Complimentary annual tune-ups
                  </li>
                </ul>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="mt-12 grid gap-4 md:grid-cols-3">
        {tiers.map((tier) => (
          <div key={tier.name} className="rounded-3xl border border-ink/10 bg-white p-6">
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-paper">
                <Award className="h-4 w-4 text-ruby" />
              </span>
              <span className="text-xs font-semibold text-ink-400">{tier.range}</span>
            </div>
            <h2 className="mt-4 font-display text-2xl font-semibold">{tier.name}</h2>
            <ul className="mt-4 space-y-2 text-xs text-ink-600">
              {tier.perks.map((perk) => (
                <li key={perk}>• {perk}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
