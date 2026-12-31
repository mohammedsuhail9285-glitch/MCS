"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Activity,
  ArrowRight,
  Bike,
  CheckCircle2,
  Compass,
  Gauge,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Wrench,
} from "lucide-react";
import { api, apiMessage } from "@/lib/api";
import { formatINR } from "@/lib/utils";
import { useMe } from "@/hooks/useAuth";
import { useAddToCart } from "@/hooks/useCart";
import { useUIStore } from "@/store/ui";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { RideDnaResponse, RidePosture, RideTerrain } from "@/types";

const TERRAINS: { id: RideTerrain; title: string; subtitle: string }[] = [
  { id: "city-monsoon", title: "City & Monsoon", subtitle: "Potholes, speed-breakers & wet tarmac" },
  { id: "tarmac-endurance", title: "Tarmac Endurance", subtitle: "Fast highway loops & peloton pace" },
  { id: "mountain-trail", title: "Ghats & Trails", subtitle: "Steep climbs, gravel & singletrack" },
  { id: "weekend-fitness", title: "Weekend Fitness", subtitle: "Morning park loops & mixed roads" },
  { id: "electric-commute", title: "E-Bike Commute", subtitle: "Zero-sweat pedal-assist mobility" },
];

const POSTURES: { id: RidePosture; label: string; note: string }[] = [
  { id: "upright", label: "Upright Comfort", note: "Heads-up traffic view" },
  { id: "balanced", label: "Balanced Endurance", note: "All-day versatility" },
  { id: "aero", label: "Aggressive Aero", note: "Low drag & speed" },
];

export default function RideDnaPage() {
  const router = useRouter();
  const { data: user } = useMe();
  const addToCart = useAddToCart();
  const { openCart, openConcierge } = useUIStore();

  const [heightCm, setHeightCm] = useState(174);
  const [inseamCm, setInseamCm] = useState<string>("81");
  const [terrain, setTerrain] = useState<RideTerrain>("city-monsoon");
  const [posture, setPosture] = useState<RidePosture>("balanced");
  const [weeklyKm, setWeeklyKm] = useState(60);
  const [budgetMax, setBudgetMax] = useState(45000);
  const [riderGoal, setRiderGoal] = useState("");

  const [loading, setLoading] = useState(false);
  const [addingKit, setAddingKit] = useState(false);
  const [result, setResult] = useState<RideDnaResponse | null>(null);

  const generateRideDna = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const parsedInseam = inseamCm.trim() ? Number(inseamCm) : undefined;
      const data = await api<RideDnaResponse>("/ai/ride-dna", {
        method: "POST",
        body: JSON.stringify({
          heightCm,
          inseamCm: parsedInseam && Number.isFinite(parsedInseam) ? parsedInseam : undefined,
          terrain,
          posture,
          weeklyKm,
          budgetMax,
          riderGoal: riderGoal.trim() || undefined,
        }),
      });
      setResult(data);
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setLoading(false);
    }
  };

  const handleAddSingle = async (variantId: string | null, label: string) => {
    if (!variantId) {
      toast.error("Please select a size on the product page.");
      return;
    }
    if (!user) {
      toast.info("Sign in to add your matched bike to cart");
      router.push("/account/login?next=/ride-dna");
      return;
    }
    try {
      await addToCart.mutateAsync({ variantId, quantity: 1 });
      toast.success(`Added ${label} to cart`);
      openCart();
    } catch (error) {
      toast.error(apiMessage(error));
    }
  };

  const handleAddCompleteKit = async () => {
    if (!result || result.recommendations.length === 0) return;
    if (!user) {
      toast.info("Sign in to add your Complete Ride Kit to cart");
      router.push("/account/login?next=/ride-dna");
      return;
    }
    const primaryBike = result.recommendations[0];
    if (!primaryBike.recommendedVariantId) {
      toast.error("Primary bike variant is currently unavailable.");
      return;
    }
    setAddingKit(true);
    try {
      await addToCart.mutateAsync({ variantId: primaryBike.recommendedVariantId, quantity: 1 });
      for (const addOn of result.kitAddOns) {
        await addToCart.mutateAsync({ variantId: addOn.recommendedVariantId, quantity: 1 });
      }
      toast.success("Complete Ride Kit added to your cart!");
      openCart();
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setAddingKit(false);
    }
  };

  return (
    <div className="container-x py-10 lg:py-16">
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-ink px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-lime">
            <Sparkles className="h-3.5 w-3.5" />
            AI Ride DNA &amp; Kit Studio
          </div>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
            Decode your biomechanical Ride DNA.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-500">
            Unlike generic size charts, our AI Ride DNA engine combines your body geometry, Indian
            road conditions, and riding cadence to match you with exact in-stock frame sizes and a
            ready-to-ride workshop kit.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => openConcierge({ prompt: "Compare road vs hybrid bikes for Indian monsoon roads" })}
        >
          <Wrench className="h-4 w-4" /> Ask AI Mechanic
        </Button>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[0.95fr_1.05fr]">
        {/* Left: Telemetry Input */}
        <form
          onSubmit={generateRideDna}
          className="space-y-6 rounded-3xl border border-ink/10 bg-white p-6 shadow-card sm:p-8"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold">1. Rider Telemetry</h2>
            <span className="text-xs font-medium text-ink-400">60-second profiling</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Height (cm)"
              type="number"
              min={125}
              max={215}
              value={heightCm}
              onChange={(e) => setHeightCm(Number(e.target.value))}
            />
            <Input
              label="Inseam (cm, optional)"
              type="number"
              min={50}
              max={110}
              placeholder="Auto-estimated if blank"
              value={inseamCm}
              onChange={(e) => setInseamCm(e.target.value)}
            />
          </div>

          <div>
            <p className="mb-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-ink-500">
              2. Primary Indian Terrain
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {TERRAINS.map((item) => {
                const active = terrain === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTerrain(item.id)}
                    className={`rounded-2xl border p-3.5 text-left transition ${
                      active
                        ? "border-ink bg-ink text-paper shadow-sm"
                        : "border-ink/10 bg-ink-50/50 text-ink hover:border-ink/30"
                    }`}
                  >
                    <p className="text-sm font-semibold">{item.title}</p>
                    <p className={`mt-0.5 text-xs ${active ? "text-ink-200" : "text-ink-500"}`}>
                      {item.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-ink-500">
              3. Cockpit Posture
            </p>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {POSTURES.map((item) => {
                const active = posture === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPosture(item.id)}
                    className={`rounded-2xl border p-3 text-left transition ${
                      active
                        ? "border-ink bg-lime/40 text-ink"
                        : "border-ink/10 bg-white text-ink hover:border-ink/30"
                    }`}
                  >
                    <p className="text-xs font-bold">{item.label}</p>
                    <p className="mt-0.5 text-[11px] text-ink-500">{item.note}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="uppercase tracking-[0.12em] text-ink-500">Weekly Distance</span>
                <span className="font-mono text-ink">{weeklyKm} km/wk</span>
              </div>
              <input
                type="range"
                min={10}
                max={300}
                step={10}
                value={weeklyKm}
                onChange={(e) => setWeeklyKm(Number(e.target.value))}
                className="mt-2 w-full accent-ink"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="uppercase tracking-[0.12em] text-ink-500">Target Budget</span>
                <span className="font-mono text-ink">{formatINR(budgetMax)}</span>
              </div>
              <input
                type="range"
                min={12000}
                max={200000}
                step={3000}
                value={budgetMax}
                onChange={(e) => setBudgetMax(Number(e.target.value))}
                className="mt-2 w-full accent-ink"
              />
            </div>
          </div>

          <Input
            label="Specific goal (optional)"
            placeholder="e.g., 20km daily office commute in Bengaluru rain"
            value={riderGoal}
            onChange={(e) => setRiderGoal(e.target.value)}
          />

          <Button type="submit" size="lg" className="w-full" loading={loading}>
            <Sparkles className="h-4 w-4" />
            {result ? "Recalculate My Ride DNA" : "Generate My Ride DNA"}
          </Button>
        </form>

        {/* Right: AI Output */}
        <div className="space-y-6">
          {!result ? (
            <div className="flex h-full min-h-[460px] flex-col items-center justify-center rounded-3xl border border-dashed border-ink/20 bg-ink-50/40 p-8 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-ink text-lime">
                <Compass className="h-7 w-7" />
              </div>
              <h3 className="mt-5 font-display text-2xl font-semibold">
                Your AI Ride Blueprint awaits
              </h3>
              <p className="mt-2 max-w-md text-sm text-ink-500">
                Adjust your height, terrain, and budget on the left, then click{" "}
                <span className="font-semibold text-ink">Generate My Ride DNA</span> to unlock your
                rider archetype, frame geometry, and live catalog matches.
              </p>
              <div className="mt-6 grid w-full max-w-md gap-3 text-left sm:grid-cols-2">
                <div className="rounded-2xl bg-white p-3.5 shadow-sm">
                  <Ruler className="h-4 w-4 text-ruby" />
                  <p className="mt-1.5 text-xs font-semibold">Exact Variant Sizing</p>
                  <p className="text-[11px] text-ink-500">Matched against live warehouse stock</p>
                </div>
                <div className="rounded-2xl bg-white p-3.5 shadow-sm">
                  <ShieldCheck className="h-4 w-4 text-ruby" />
                  <p className="mt-1.5 text-xs font-semibold">One-Click Ride Kit</p>
                  <p className="text-[11px] text-ink-500">Bike + essential safety gear bundled</p>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Archetype & Biomechanics Card */}
              <div className="rounded-3xl bg-ink p-6 text-paper shadow-lift sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-lime px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-ink">
                    <Activity className="h-3.5 w-3.5" />
                    {result.profile.archetype}
                  </span>
                  <span className="text-[11px] uppercase tracking-[0.16em] text-ink-300">
                    Engine: {result.engine === "local" ? "Maharaja Telemetry AI" : result.engine.toUpperCase()}
                  </span>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-ink-100">{result.aiSummary}</p>

                <div className="mt-6 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl bg-white/10 p-3.5">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-lime">
                      Frame Size
                    </p>
                    <p className="mt-1 font-display text-lg font-semibold">
                      {result.profile.frameSizeLabel}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-3.5">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-lime">
                      Saddle Height
                    </p>
                    <p className="mt-1 font-display text-lg font-semibold">
                      ~{result.profile.saddleHeightCm} cm
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-3.5">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-lime">
                      Tyre Spec
                    </p>
                    <p className="mt-1 text-xs font-medium leading-snug text-paper">
                      {result.profile.recommendedTyreProfile}
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-xs text-ink-300">{result.profile.cockpitReachNote}</p>
              </div>

              {/* Matched Bikes */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xl font-semibold">
                    Top Catalog Matches ({result.recommendations.length})
                  </h3>
                  {result.recommendations.length > 0 && result.kitAddOns.length > 0 ? (
                    <Button
                      size="sm"
                      variant="lime"
                      onClick={handleAddCompleteKit}
                      loading={addingKit}
                    >
                      <ShoppingBag className="h-3.5 w-3.5" /> Add Complete Kit
                    </Button>
                  ) : null}
                </div>

                {result.recommendations.map((rec, idx) => (
                  <div
                    key={rec.product.id}
                    className="flex flex-col gap-4 rounded-2xl border border-ink/10 bg-white p-4 shadow-sm sm:flex-row"
                  >
                    <Link
                      href={`/products/${rec.product.slug}`}
                      className="relative h-36 w-full shrink-0 overflow-hidden rounded-xl bg-ink-50 sm:w-44"
                    >
                      {rec.product.images[0]?.url ? (
                        <Image
                          src={rec.product.images[0].url}
                          alt={rec.product.name}
                          fill
                          sizes="176px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          <Bike className="h-8 w-8 text-ink-300" />
                        </div>
                      )}
                      <span className="absolute left-2 top-2 rounded-full bg-ink px-2.5 py-0.5 text-[11px] font-bold text-lime">
                        {rec.fitScore}% Fit {idx === 0 ? "· Best" : ""}
                      </span>
                    </Link>

                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-400">
                              {rec.product.brand} · {rec.product.category?.name}
                            </p>
                            <Link
                              href={`/products/${rec.product.slug}`}
                              className="font-display text-lg font-semibold hover:underline"
                            >
                              {rec.product.name}
                            </Link>
                          </div>
                          <p className="font-display text-lg font-bold">
                            {formatINR(rec.product.priceFrom)}
                          </p>
                        </div>

                        <ul className="mt-2 space-y-1">
                          {rec.reasons.map((reason) => (
                            <li key={reason} className="flex items-start gap-1.5 text-xs text-ink-600">
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                              <span>{reason}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 pt-3">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-600">
                          <Gauge className="h-3.5 w-3.5 text-ruby" />
                          Matched size:{" "}
                          <strong className="text-ink">{rec.recommendedSize || "Standard"}</strong>
                        </span>
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/products/${rec.product.slug}`}
                            className="text-xs font-semibold text-ink-600 hover:text-ink"
                          >
                            View specs <ArrowRight className="inline h-3 w-3" />
                          </Link>
                          <Button
                            size="sm"
                            onClick={() => handleAddSingle(rec.recommendedVariantId, rec.product.name)}
                          >
                            Add to cart
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
