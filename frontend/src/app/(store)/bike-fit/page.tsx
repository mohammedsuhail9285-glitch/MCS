"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowRight, CheckCircle2, Ruler } from "lucide-react";
import { api, apiMessage } from "@/lib/api";
import { Input, Select } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

type Style = "road" | "mountain" | "hybrid";

function recommendSize(heightCm: number, inseamCm: number, style: Style) {
  if (style === "road") {
    const cm = Math.round(inseamCm * 0.665);
    const label =
      heightCm < 163 ? "48–50 cm (XS)" : heightCm < 171 ? "52 cm (S)" : heightCm < 179 ? "54 cm (M)" : heightCm < 186 ? "56 cm (L)" : "58–60 cm (XL)";
    return { frame: label, detail: `Theoretical seat-tube ~${cm} cm`, category: "road-bikes" };
  }
  if (style === "mountain") {
    const label =
      heightCm < 163 ? '15" (XS/S)' : heightCm < 173 ? '16–17" (S/M)' : heightCm < 182 ? '18–19" (M/L)' : '20–21" (L/XL)';
    return { frame: label, detail: "Trail / XC standover tuned", category: "mountain-bikes" };
  }
  const label =
    heightCm < 165 ? "S (15–16\")" : heightCm < 176 ? "M (17–18\")" : heightCm < 186 ? "L (19–20\")" : "XL (21\")";
  return { frame: label, detail: "Upright commuter geometry", category: "hybrid-bikes" };
}

export default function BikeFitPage() {
  const [height, setHeight] = useState(174);
  const [inseam, setInseam] = useState(81);
  const [style, setStyle] = useState<Style>("road");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [booked, setBooked] = useState(false);

  const rec = useMemo(() => recommendSize(height || 170, inseam || 78, style), [height, inseam, style]);
  const saddleHeight = Math.round((inseam || 78) * 0.883 * 10) / 10;

  const bookFit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      toast.error("Please enter your name and email.");
      return;
    }
    setSubmitting(true);
    try {
      await api("/contact", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          subject: "[Bike Fit Booking] Studio Fit Session",
          message: `Riding style: ${style}\nHeight: ${height} cm\nInseam: ${inseam} cm\nRecommended size: ${rec.frame}`,
        }),
      });
      setBooked(true);
      toast.success("Bike fit request submitted");
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container-x py-10 lg:py-16">
      <div className="max-w-3xl">
        <p className="eyebrow">Precision Sizing & Studio Fit</p>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
          Find your exact frame size.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-500">
          The right fit means more power, zero knee or back strain, and hours more comfort in the
          saddle. Calculate your starting size below, try our{" "}
          <Link href="/ride-dna" className="font-semibold text-ink underline">
            AI Ride DNA Matcher
          </Link>
          , or book a fit check at our Pollachi showroom.
        </p>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="rounded-3xl border border-ink/10 bg-white p-6 sm:p-8">
          <div className="flex items-center gap-2">
            <Ruler className="h-4 w-4 text-ruby" />
            <h2 className="font-display text-xl font-semibold">Interactive Frame Size Calculator</h2>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <Input
              label="Height (cm)"
              type="number"
              min={130}
              max={215}
              value={height}
              onChange={(e) => setHeight(Number(e.target.value))}
            />
            <Input
              label="Inseam (cm)"
              type="number"
              min={55}
              max={105}
              value={inseam}
              onChange={(e) => setInseam(Number(e.target.value))}
            />
            <Select label="Riding style" value={style} onChange={(e) => setStyle(e.target.value as Style)}>
              <option value="road">Road / Gravel</option>
              <option value="mountain">Mountain (MTB)</option>
              <option value="hybrid">Hybrid / City</option>
            </Select>
          </div>

          <div className="mt-6 grid gap-4 rounded-2xl bg-ink p-6 text-paper sm:grid-cols-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-lime">
                Recommended frame size
              </p>
              <p className="mt-2 font-display text-3xl font-bold">{rec.frame}</p>
              <p className="mt-1 text-xs text-paper/70">{rec.detail}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-lime">
                Estimated saddle height
              </p>
              <p className="mt-2 font-display text-3xl font-bold">{saddleHeight} cm</p>
              <p className="mt-1 text-xs text-paper/70">Bottom bracket center to saddle top</p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <Link href={`/products?category=${rec.category}`} className="btn-primary">
              Shop matching bicycles <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/services" className="btn-outline">
              Workshop services
            </Link>
          </div>
        </div>

        <div className="rounded-3xl border border-ink/10 bg-white p-6 sm:p-8">
          <p className="eyebrow">1-on-1 Studio Fit</p>
          <h2 className="mt-2 font-display text-2xl font-semibold">Book a Pro Bike Fit</h2>
          <p className="mt-2 text-xs leading-relaxed text-ink-500">
            Includes cleat alignment, saddle pressure &amp; width check, handlebar reach/drop
            tuning, and a full post-fit measurement sheet (₹2,999 — waived on new bike purchases).
          </p>

          {booked ? (
            <div className="mt-6 flex items-start gap-3 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
              <p>Your studio bike fit request is confirmed. Our fit specialist will contact you shortly.</p>
            </div>
          ) : (
            <form onSubmit={bookFit} className="mt-6 space-y-3">
              <Input
                label="Full name"
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <Input
                label="Email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Input
                label="Phone"
                type="tel"
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              <Button type="submit" className="w-full" size="lg" loading={submitting}>
                Request Bike Fit <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
