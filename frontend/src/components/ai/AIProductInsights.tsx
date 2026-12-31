"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Compass, ShieldCheck, Sparkles, Wrench } from "lucide-react";
import { api } from "@/lib/api";
import { useUIStore } from "@/store/ui";
import { Button } from "@/components/ui/Button";
import type { AIProductInsightsResponse } from "@/types";

export function AIProductInsights({ slug, productName }: { slug: string; productName: string }) {
  const { openConcierge } = useUIStore();
  const [insights, setInsights] = useState<AIProductInsightsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api<AIProductInsightsResponse>(`/ai/product-insights/${encodeURIComponent(slug)}`)
      .then((data) => {
        if (active) setInsights(data);
      })
      .catch(() => {
        if (active) setInsights(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mt-8 rounded-3xl border border-ink/10 bg-ink-50/40 p-6">
        <div className="h-5 w-48 animate-pulse rounded bg-ink/10" />
        <div className="mt-3 h-16 animate-pulse rounded-2xl bg-ink/10" />
      </div>
    );
  }

  if (!insights) return null;

  return (
    <section className="mt-10 rounded-3xl border border-ink/10 bg-ink p-6 text-paper shadow-card sm:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lime px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-ink">
            <Sparkles className="h-3 w-3" /> Maharaja AI Telemetry
          </span>
          <h2 className="mt-2.5 font-display text-2xl font-semibold tracking-tight">
            Indian Road &amp; Rider Intelligence
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-white/10 px-4 py-2.5 text-right">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-lime">
              Road Readiness
            </p>
            <p className="font-display text-2xl font-bold">{insights.indianRoadScore}/100</p>
          </div>
          <Button
            type="button"
            variant="lime"
            size="sm"
            onClick={() =>
              openConcierge({
                productSlug: slug,
                prompt: `Is the ${productName} good for Indian monsoon roads and what size should I pick?`,
              })
            }
          >
            <Wrench className="h-3.5 w-3.5" /> Ask Mechanic
          </Button>
        </div>
      </div>

      <p className="mt-4 text-sm text-ink-100">{insights.indianRoadVerdict}</p>

      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <div className="rounded-2xl bg-white/5 p-4">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-lime">
            <ShieldCheck className="h-4 w-4" /> Spec Strengths
          </p>
          <ul className="mt-3 space-y-2">
            {insights.pros.map((pro) => (
              <li key={pro} className="flex items-start gap-2 text-xs leading-relaxed text-ink-100">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-lime" />
                <span>{pro}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl bg-white/5 p-4">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-amber-300">
            <AlertCircle className="h-4 w-4" /> Mechanic Watch-outs
          </p>
          <ul className="mt-3 space-y-2">
            {insights.watchOuts.map((item) => (
              <li key={item} className="flex items-start gap-2 text-xs leading-relaxed text-ink-100">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 border-t border-white/10 pt-3 text-[11px] text-ink-300">
            {insights.reviewSentiment}
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-ink-300">
            <Compass className="h-3.5 w-3.5 text-lime" /> Ideal for{" "}
            <strong className="text-paper">{insights.riderArchetype}</strong>:
          </span>
          {insights.bestFor.map((tag) => (
            <span key={tag} className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] text-paper">
              {tag}
            </span>
          ))}
        </div>
        <Link href="/ride-dna" className="font-semibold text-lime hover:underline">
          Check your Ride DNA match →
        </Link>
      </div>
    </section>
  );
}
