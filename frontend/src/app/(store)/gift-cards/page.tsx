"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowRight, Check, CheckCircle2, Copy, Gift } from "lucide-react";
import { api, apiMessage } from "@/lib/api";
import { loadRazorpayScript } from "@/lib/razorpay";
import { Input, Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { formatINR } from "@/lib/utils";
import { STORE_CONFIG } from "@/config/store";

const amounts = [500, 1000, 2500, 5000];

interface GiftOrderResponse {
  demoMode?: boolean;
  demoPaymentId?: string;
  demoSignature?: string;
  keyId: string;
  razorpayOrderId: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  prefill: { name: string; email: string };
}

interface IssuedVoucher {
  code: string;
  amount: number;
  expiresAt: string;
  recipientEmail: string;
}

export default function GiftCardsPage() {
  const [amount, setAmount] = useState(1000);
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [issued, setIssued] = useState<IssuedVoucher | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderName.trim() || !senderEmail.trim() || !recipientEmail.trim()) {
      toast.error("Please fill in your details and the recipient email.");
      return;
    }
    setSubmitting(true);
    try {
      const orderInfo = await api<GiftOrderResponse>("/gift-cards/create", {
        method: "POST",
        body: JSON.stringify({
          amount,
          recipientName: recipientName.trim(),
          recipientEmail: recipientEmail.trim(),
          senderName: senderName.trim(),
          senderEmail: senderEmail.trim(),
          message: message.trim(),
        }),
      });

      if (orderInfo.demoMode && orderInfo.demoPaymentId && orderInfo.demoSignature) {
        const voucher = await api<IssuedVoucher>("/gift-cards/verify", {
          method: "POST",
          body: JSON.stringify({
            amount,
            recipientName: recipientName.trim(),
            recipientEmail: recipientEmail.trim(),
            senderName: senderName.trim(),
            senderEmail: senderEmail.trim(),
            message: message.trim(),
            razorpay_order_id: orderInfo.razorpayOrderId,
            razorpay_payment_id: orderInfo.demoPaymentId,
            razorpay_signature: orderInfo.demoSignature,
          }),
        });
        setIssued(voucher);
        toast.success(`Voucher ${voucher.code} issued`);
        return;
      }

      await loadRazorpayScript();
      if (!window.Razorpay) {
        throw new Error("Payment gateway failed to load");
      }

      await new Promise<void>((resolve, reject) => {
        const rzp = new window.Razorpay!({
          key: orderInfo.keyId,
          amount: orderInfo.amount,
          currency: orderInfo.currency,
          name: orderInfo.name,
          description: orderInfo.description,
          order_id: orderInfo.razorpayOrderId,
          prefill: orderInfo.prefill,
          theme: { color: "#0B0F0E" },
          handler: async (resp: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            try {
              const voucher = await api<IssuedVoucher>("/gift-cards/verify", {
                method: "POST",
                body: JSON.stringify({
                  amount,
                  recipientName: recipientName.trim(),
                  recipientEmail: recipientEmail.trim(),
                  senderName: senderName.trim(),
                  senderEmail: senderEmail.trim(),
                  message: message.trim(),
                  razorpay_order_id: resp.razorpay_order_id,
                  razorpay_payment_id: resp.razorpay_payment_id,
                  razorpay_signature: resp.razorpay_signature,
                }),
              });
              setIssued(voucher);
              toast.success(`Voucher ${voucher.code} issued`);
              resolve();
            } catch (err) {
              reject(err);
            }
          },
          modal: { ondismiss: () => resolve() },
        });
        rzp.open();
      });
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const copyCode = async () => {
    if (!issued) return;
    await navigator.clipboard.writeText(issued.code);
    setCopied(true);
    toast.success("Voucher code copied");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="container-x py-10 lg:py-16">
      <div className="max-w-2xl">
        <p className="eyebrow">Digital Gift Vouchers</p>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
          Give the gift of the ride.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-500">
          Valid across all bicycles, apparel, components, and workshop services at{" "}
          {STORE_CONFIG.storeName}, {STORE_CONFIG.city} — issued as an instant single-use checkout
          voucher upon payment verification.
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
            Digital Gift Voucher
          </p>
          <p className="mt-1 font-display text-4xl font-bold">{formatINR(amount)}</p>
          {issued ? (
            <div className="mt-4 inline-block rounded-lg border border-lime/40 bg-white/10 px-3 py-1.5 font-mono text-sm font-bold text-lime">
              {issued.code}
            </div>
          ) : null}
          <div className="mt-8 border-t border-white/15 pt-4 text-xs text-paper/70">
            <p>To: {recipientName || "A Fellow Cyclist"}</p>
            {message ? <p className="mt-1 italic text-paper/90">“{message}”</p> : null}
          </div>
        </div>

        <div className="rounded-3xl border border-ink/10 bg-white p-6 sm:p-8">
          <h2 className="font-display text-2xl font-semibold">Select voucher denomination</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {amounts.map((val) => (
              <button
                key={val}
                type="button"
                disabled={Boolean(issued)}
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

          {issued ? (
            <div className="mt-6 space-y-4 rounded-2xl bg-emerald-50 p-5 text-sm text-emerald-900">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <p className="font-semibold">
                    {formatINR(issued.amount)} Gift Voucher Issued!
                  </p>
                  <p className="mt-1 text-xs">
                    Share this single-use code with <strong>{issued.recipientEmail}</strong>. It
                    can be applied directly in the Coupon box at checkout.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <code className="rounded-lg border border-emerald-300 bg-white px-3 py-2 font-mono text-sm font-bold text-ink">
                  {issued.code}
                </code>
                <Button type="button" size="sm" variant="outline" onClick={copyCode}>
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? "Copied" : "Copy code"}
                </Button>
                <Link href="/products" className="btn-primary text-xs">
                  Shop &amp; Redeem <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <button
                type="button"
                onClick={() => setIssued(null)}
                className="text-xs font-medium underline"
              >
                Buy another voucher
              </button>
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
                  Issue {formatINR(amount)} Gift Voucher <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
