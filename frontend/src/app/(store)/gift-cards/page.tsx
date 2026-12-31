"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ArrowRight, CheckCircle2, Gift } from "lucide-react";
import { api, apiMessage } from "@/lib/api";
import { Input, Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { formatINR } from "@/lib/utils";
import { STORE_CONFIG } from "@/config/store";

const amounts = [1000, 2500, 5000, 10000];

export default function GiftCardsPage() {
  const [amount, setAmount] = useState(2500);
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderName.trim() || !senderEmail.trim() || !recipientEmail.trim()) {
      toast.error("Please fill in your details and the recipient email.");
      return;
    }
    setSubmitting(true);
    try {
      await api("/contact", {
        method: "POST",
        body: JSON.stringify({
          name: senderName.trim(),
          email: senderEmail.trim(),
          subject: `[Gift Card Request] ${formatINR(amount)}`,
          message: [
            `Amount: ${formatINR(amount)}`,
            `Recipient: ${recipientName || "Rider"} <${recipientEmail}>`,
            message ? `Message: ${message}` : "",
          ]
            .filter(Boolean)
            .join("\n"),
        }),
      });
      setSubmitted(true);
      toast.success("Gift card request submitted");
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container-x py-10 lg:py-16">
      <div className="max-w-2xl">
        <p className="eyebrow">Digital Gift Cards</p>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
          Give the gift of the ride.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-500">
          Valid across all bicycles, apparel, components, and workshop services at{" "}
          {STORE_CONFIG.storeName}, {STORE_CONFIG.city} — issued on request with zero processing
          fees.
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
        <div className="relative overflow-hidden rounded-3xl bg-ink p-8 text-paper shadow-card">
          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-lime/20 blur-2xl" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-[0.2em]">
              {STORE_CONFIG.storeName}
            </span>
            <Gift className="h-5 w-5 text-lime" />
          </div>
          <p className="mt-10 text-[10px] font-bold uppercase tracking-[0.2em] text-paper/60">
            Digital Gift Card
          </p>
          <p className="mt-1 font-display text-4xl font-bold">{formatINR(amount)}</p>
          <div className="mt-8 border-t border-white/15 pt-4 text-xs text-paper/70">
            <p>To: {recipientName || "A Fellow Cyclist"}</p>
            {message ? <p className="mt-1 italic text-paper/90">“{message}”</p> : null}
          </div>
        </div>

        <div className="rounded-3xl border border-ink/10 bg-white p-6 sm:p-8">
          <h2 className="font-display text-2xl font-semibold">Configure your gift card</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {amounts.map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setAmount(val)}
                className={`rounded-full border px-4 py-2 text-xs font-bold transition ${
                  amount === val
                    ? "border-ink bg-ink text-paper"
                    : "border-ink/15 bg-white text-ink hover:border-ink"
                }`}
              >
                {formatINR(val)}
              </button>
            ))}
          </div>

          {submitted ? (
            <div className="mt-6 flex items-start gap-3 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">Gift card request received!</p>
                <p className="mt-1 text-xs">
                  Our team will send a payment link and your digital voucher code for{" "}
                  {formatINR(amount)} to {senderEmail}.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 grid gap-3 sm:grid-cols-2">
              <Input
                label="Recipient name"
                placeholder="Friend's name"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
              />
              <Input
                label="Recipient email"
                type="email"
                placeholder="friend@example.com"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                required
              />
              <Input
                label="Your name"
                placeholder="Your name"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                required
              />
              <Input
                label="Your email"
                type="email"
                placeholder="you@example.com"
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
                required
              />
              <div className="sm:col-span-2">
                <Textarea
                  label="Personal message (optional)"
                  placeholder="Happy riding! Pick out something great."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" size="lg" className="w-full" loading={submitting}>
                  Request {formatINR(amount)} Gift Card <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
