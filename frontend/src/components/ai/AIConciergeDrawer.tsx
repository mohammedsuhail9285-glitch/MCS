"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Bike, Send, Sparkles, Wrench, X } from "lucide-react";
import { toast } from "sonner";
import { api, apiMessage } from "@/lib/api";
import { formatINR } from "@/lib/utils";
import { useUIStore } from "@/store/ui";
import { Button } from "@/components/ui/Button";
import type { AIConciergeResponse, Product } from "@/types";

interface ChatTurn {
  id: string;
  role: "user" | "assistant";
  text: string;
  products?: Product[];
  sizingTip?: { frameSize: string; saddleHeightCm: number } | null;
}

const QUICK_PROMPTS = [
  "Best bike under ₹40,000 for monsoon potholes",
  "What frame size for 5'9\" rider?",
  "Mountain bike with hydraulic disc brakes",
  "Lightweight road bike for weekend endurance",
];

export function AIConciergeDrawer() {
  const {
    conciergeOpen,
    conciergeProductSlug,
    conciergeInitialPrompt,
    openConcierge,
    closeConcierge,
  } = useUIStore();

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Hey rider! I'm the Maharaja AI Mechanic. Ask me to find bikes by budget, Indian road terrain, frame sizing, or compare components from our Pollachi showroom catalog.",
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userTurn: ChatTurn = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
    };
    setTurns((prev) => [...prev, userTurn]);
    setInput("");
    setLoading(true);

    try {
      const res = await api<AIConciergeResponse>("/ai/concierge", {
        method: "POST",
        body: JSON.stringify({
          message: trimmed,
          productSlug: conciergeProductSlug || undefined,
        }),
      });
      setTurns((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: res.reply,
          products: res.suggestedProducts,
          sizingTip: res.sizingTip,
        },
      ]);
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (conciergeOpen && conciergeInitialPrompt) {
      setInput(conciergeInitialPrompt);
    }
  }, [conciergeOpen, conciergeInitialPrompt]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [turns, loading]);

  useEffect(() => {
    if (!conciergeOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeConcierge();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [conciergeOpen, closeConcierge]);

  return (
    <>
      {/* Floating AI Mechanic Trigger */}
      {!conciergeOpen ? (
        <button
          type="button"
          onClick={() => openConcierge()}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-ink px-4 py-3 text-xs font-bold uppercase tracking-[0.14em] text-lime shadow-lift transition hover:scale-[1.03] hover:bg-ink-800"
          aria-label="Open Maharaja AI Mechanic"
        >
          <Sparkles className="h-4 w-4" />
          <span className="hidden sm:inline">AI Mechanic</span>
        </button>
      ) : null}

      {/* Slide-over Drawer */}
      <div className={conciergeOpen ? "fixed inset-0 z-[88]" : "pointer-events-none fixed inset-0 z-[88]"}>
        <div
          className={`absolute inset-0 bg-ink/50 backdrop-blur-sm transition-opacity ${
            conciergeOpen ? "opacity-100" : "opacity-0"
          }`}
          onClick={closeConcierge}
          aria-hidden="true"
        />

        <aside
          className={`absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-paper shadow-lift transition-transform duration-300 ${
            conciergeOpen ? "translate-x-0" : "translate-x-full"
          }`}
          role="dialog"
          aria-modal="true"
          aria-label="Maharaja AI Mechanic"
        >
          <div className="flex items-center justify-between border-b border-ink/10 bg-ink px-5 py-4 text-paper">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-lime text-ink">
                <Wrench className="h-4 w-4" />
              </span>
              <div>
                <p className="font-display text-base font-semibold leading-tight">
                  Maharaja AI Mechanic
                </p>
                <p className="text-[11px] text-ink-300">
                  {conciergeProductSlug
                    ? `Context: ${conciergeProductSlug.replace(/-/g, " ")}`
                    : "Live catalog & sizing intelligence"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={closeConcierge}
              className="rounded-full p-2 text-ink-300 hover:bg-white/10 hover:text-paper"
              aria-label="Close AI Mechanic"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            {turns.map((turn) => (
              <div
                key={turn.id}
                className={`flex flex-col ${turn.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    turn.role === "user"
                      ? "bg-ink text-paper"
                      : "border border-ink/10 bg-ink-50/70 text-ink"
                  }`}
                >
                  {turn.text}
                </div>

                {turn.sizingTip ? (
                  <div className="mt-2 w-full max-w-[88%] rounded-xl border border-lime-400/60 bg-lime-50 px-3.5 py-2.5 text-xs text-ink">
                    <span className="font-bold">Biomechanical Estimate:</span>{" "}
                    {turn.sizingTip.frameSize} · Saddle height ~{turn.sizingTip.saddleHeightCm} cm
                  </div>
                ) : null}

                {turn.products && turn.products.length > 0 ? (
                  <div className="mt-2.5 w-full space-y-2">
                    {turn.products.map((product) => (
                      <Link
                        key={product.id}
                        href={`/products/${product.slug}`}
                        onClick={closeConcierge}
                        className="flex items-center gap-3 rounded-xl border border-ink/10 bg-white p-2.5 transition hover:border-ink/30"
                      >
                        <div className="relative h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-ink-50">
                          {product.images[0]?.url ? (
                            <Image
                              src={product.images[0].url}
                              alt={product.name}
                              fill
                              sizes="64px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center">
                              <Bike className="h-5 w-5 text-ink-300" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-ink">{product.name}</p>
                          <p className="text-[11px] text-ink-400">
                            {product.brand} · {product.brakeType || product.category?.name}
                          </p>
                          <p className="mt-0.5 text-xs font-bold text-ink">
                            {formatINR(product.priceFrom)}
                          </p>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-ink-400" />
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}

            {loading ? (
              <div className="flex items-center gap-2 text-xs text-ink-400">
                <Sparkles className="h-3.5 w-3.5 animate-pulse text-ruby" />
                Scanning workshop catalog &amp; specs...
              </div>
            ) : null}
          </div>

          {/* Quick prompts + Ride DNA link */}
          <div className="border-t border-ink/10 bg-ink-50/40 px-5 py-3">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink-400">
                Quick asks
              </span>
              <Link
                href="/ride-dna"
                onClick={closeConcierge}
                className="text-[11px] font-semibold text-ruby hover:underline"
              >
                Open AI Ride DNA Studio →
              </Link>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  className="rounded-full border border-ink/10 bg-white px-2.5 py-1 text-[11px] text-ink-600 transition hover:border-ink hover:text-ink"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-ink/10 bg-white px-4 py-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about bikes, budget, sizing..."
              className="flex-1 rounded-xl border border-ink/15 bg-ink-50/40 px-3.5 py-2.5 text-sm outline-none focus:border-ink"
            />
            <Button type="submit" size="sm" loading={loading} aria-label="Send message">
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </aside>
      </div>
    </>
  );
}
