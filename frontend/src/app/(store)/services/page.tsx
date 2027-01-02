"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Check, Clock, ShieldCheck, Wrench, ArrowRight, Calendar } from "lucide-react";
import { api, apiMessage } from "@/lib/api";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { formatDate, formatINR } from "@/lib/utils";
import { STORE_CONFIG } from "@/config/store";
import type { ServiceBooking } from "@/types";

const packages = [
  {
    id: "basic-tune-up",
    name: "Essential Safety Tune-Up",
    price: 999,
    duration: "Same day",
    description: "Ideal before weekend rides or after monsoon commutes.",
    items: [
      "Full gear & derailleur indexing",
      "Brake pad alignment & cable tensioning",
      "Chain degrease & dry/wet lubrication",
      "Tyre pressure & bolt torque check",
    ],
  },
  {
    id: "complete-overhaul",
    name: "Complete Pro Overhaul",
    price: 2499,
    duration: "24–48 hours",
    featured: true,
    description: "Deep strip-down, ultrasonic drivetrain clean, and precision rebuild.",
    items: [
      "Everything in Essential Tune-Up",
      "Bottom bracket, headset & hub bearing service",
      "Wheel truing & spoke tension balance",
      "Full frame wash, polish & protection",
    ],
  },
  {
    id: "hydraulic-suspension",
    name: "Hydraulic Bleed & Suspension",
    price: 1799,
    duration: "24 hours",
    description: "Restore crisp lever feel and plush fork travel for trail bikes.",
    items: [
      "Front & rear hydraulic brake bleed",
      "Rotor truing & contamination clean",
      "Fork lower-leg service & air-spring check",
      "Seal inspection & sag calibration",
    ],
  },
  {
    id: "custom-build",
    name: "Custom Build / Di2 & eTap Setup",
    price: 1499,
    duration: "By appointment",
    description: "Frame-up assembly, electronic shifting setup, or wheel building.",
    items: [
      "Internal cable / hose routing",
      "Shimano Di2 / SRAM AXS firmware & tuning",
      "Tubeless tape, valve & sealant setup",
      "Torque-spec assembly report",
    ],
  },
];

export default function ServicesPage() {
  const [selectedPkg, setSelectedPkg] = useState(packages[1].name);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [bikeModel, setBikeModel] = useState("");
  const [date, setDate] = useState("");
  const [mode, setMode] = useState(`Workshop Drop-off (${STORE_CONFIG.city})`);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [bookedRef, setBookedRef] = useState<string | null>(null);
  const [lookupId, setLookupId] = useState("");
  const [lookupContact, setLookupContact] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupResult, setLookupResult] = useState<ServiceBooking | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !bikeModel.trim()) {
      toast.error("Please fill in your name, phone number, and bicycle model.");
      return;
    }
    setSubmitting(true);
    try {
      const booking = await api<{ id: string }>("/services", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
          bikeModel: bikeModel.trim(),
          serviceType: selectedPkg,
          preferredDate: date || new Date().toISOString().slice(0, 10),
          notes: [mode, notes.trim()].filter(Boolean).join(" · "),
        }),
      });
      setBookedRef(booking.id);
      toast.success("Workshop service booking confirmed");
      setNotes("");
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupId.trim() || !lookupContact.trim()) {
      toast.error("Enter both Booking ID and your phone or email.");
      return;
    }
    setLookupLoading(true);
    setLookupResult(null);
    try {
      const data = await api<ServiceBooking>(
        `/services/status?id=${encodeURIComponent(lookupId.trim())}&contact=${encodeURIComponent(lookupContact.trim())}`,
      );
      setLookupResult(data);
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setLookupLoading(false);
    }
  };

  return (
    <div className="container-x py-10 lg:py-16">
      <div className="max-w-3xl">
        <p className="eyebrow">{STORE_CONFIG.storeName} Workshop · {STORE_CONFIG.city}</p>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
          Expert bike service for every brand.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-500">
          From quick commuter tune-ups to full Di2 builds and suspension overhauls, our certified
          mechanics keep your bicycle riding like day one.
        </p>
        <div className="mt-5 flex flex-wrap gap-3 text-xs font-medium text-ink-600">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-white px-3.5 py-1.5">
            <Wrench className="h-3.5 w-3.5 text-ruby" /> All bicycle brands serviced
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-white px-3.5 py-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-ruby" /> 14-day workmanship guarantee
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-white px-3.5 py-1.5">
            <Clock className="h-3.5 w-3.5 text-ruby" /> Mon–Sat, 10:00–19:00 IST
          </span>
        </div>
      </div>

      <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {packages.map((pkg) => {
          const active = selectedPkg === pkg.name;
          return (
            <div
              key={pkg.id}
              onClick={() => setSelectedPkg(pkg.name)}
              className={`cursor-pointer rounded-3xl border p-6 transition ${
                active
                  ? "border-ink bg-ink text-paper shadow-card"
                  : "border-ink/10 bg-white hover:border-ink/30"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-[10px] font-bold uppercase tracking-[0.18em] ${
                    active ? "text-lime" : "text-ruby"
                  }`}
                >
                  {pkg.duration}
                </span>
                {pkg.featured ? (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      active ? "bg-lime text-ink" : "bg-ink text-paper"
                    }`}
                  >
                    Popular
                  </span>
                ) : null}
              </div>
              <h2 className="mt-3 font-display text-xl font-semibold tracking-tight">{pkg.name}</h2>
              <p className="mt-2 font-display text-2xl font-bold">{formatINR(pkg.price)}</p>
              <p className={`mt-2 text-xs leading-relaxed ${active ? "text-paper/70" : "text-ink-500"}`}>
                {pkg.description}
              </p>
              <ul className="mt-4 space-y-2 text-xs">
                {pkg.items.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${active ? "text-lime" : "text-ink"}`} />
                    <span className={active ? "text-paper/85" : "text-ink-600"}>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="mt-12 grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="rounded-3xl border border-ink/10 bg-white p-6 sm:p-8">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-ruby" />
            <p className="eyebrow">Book a slot</p>
          </div>
          <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight">
            Schedule your workshop service
          </h2>

          {bookedRef ? (
            <div className="mt-6 rounded-2xl bg-emerald-50 p-6 text-emerald-900">
              <p className="text-xs font-bold uppercase tracking-wider">Booking Confirmed · {bookedRef}</p>
              <p className="mt-2 text-sm">
                We have received your request for <strong>{selectedPkg}</strong>. Our workshop
                coordinator will confirm your slot via phone or email within 2 working hours.
              </p>
              <Button className="mt-4" variant="outline" onClick={() => setBookedRef(null)}>
                Book another bicycle
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Select
                  label="Service package"
                  value={selectedPkg}
                  onChange={(e) => setSelectedPkg(e.target.value)}
                >
                  {packages.map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.name} ({formatINR(p.price)})
                    </option>
                  ))}
                </Select>
              </div>
              <Input
                label="Your name"
                placeholder="Full name"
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
              <Input
                label="Bicycle brand & model"
                placeholder="e.g. Trek Domane AL 3"
                value={bikeModel}
                onChange={(e) => setBikeModel(e.target.value)}
                required
              />
              <Input
                label="Preferred date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
              <Select label="Service mode" value={mode} onChange={(e) => setMode(e.target.value)}>
                <option value={`Workshop Drop-off (${STORE_CONFIG.city})`}>
                  Workshop Drop-off ({STORE_CONFIG.city})
                </option>
                <option value={`Local Pickup & Drop (${STORE_CONFIG.city})`}>
                  Local Pickup &amp; Drop ({STORE_CONFIG.city})
                </option>
              </Select>
              <div className="sm:col-span-2">
                <Textarea
                  label="Issues or special requests (optional)"
                  placeholder="Gear skipping on 5th cog, rear brake squeal, tubeless top-up…"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" size="lg" loading={submitting}>
                  Request service slot <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </form>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-3xl bg-ink p-7 text-paper">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-lime">Need sizing help?</p>
            <h3 className="mt-2 font-display text-2xl font-semibold">Pair your service with a Bike Fit.</h3>
            <p className="mt-2 text-xs leading-relaxed text-paper/70">
              Experiencing knee pain, numb hands, or neck strain? Use our interactive frame size
              calculator or book a 1-on-1 studio bike fit session.
            </p>
            <Link href="/bike-fit" className="btn-lime mt-5 inline-flex">
              Explore Bike Fit <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="rounded-3xl border border-ink/10 bg-white p-6">
            <h3 className="font-display text-lg font-semibold">Track your service booking</h3>
            <p className="mt-1 text-xs text-ink-500">
              Enter your Booking ID and phone number or email to check live workshop status.
            </p>
            <form onSubmit={handleLookup} className="mt-4 space-y-2.5">
              <Input
                label="Booking ID"
                placeholder="Paste booking ID"
                value={lookupId}
                onChange={(e) => setLookupId(e.target.value)}
                required
              />
              <Input
                label="Phone or Email"
                placeholder="Registered phone or email"
                value={lookupContact}
                onChange={(e) => setLookupContact(e.target.value)}
                required
              />
              <Button type="submit" variant="outline" size="sm" loading={lookupLoading}>
                Check status
              </Button>
            </form>
            {lookupResult ? (
              <div className="mt-4 rounded-2xl border border-ink/10 bg-paper p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{lookupResult.serviceType}</span>
                  <span className="rounded-full bg-ink px-2.5 py-0.5 text-[10px] font-bold uppercase text-lime">
                    {lookupResult.status}
                  </span>
                </div>
                <p className="mt-1 text-ink-500">
                  {[lookupResult.bikeBrand, lookupResult.bikeModel].filter(Boolean).join(" ") ||
                    "Bicycle"}{" "}
                  · Preferred: {formatDate(lookupResult.preferredDate)}
                </p>
              </div>
            ) : null}
          </div>

          <div className="rounded-3xl border border-ink/10 bg-white p-6">
            <h3 className="font-display text-lg font-semibold">Workshop address</h3>
            <p className="mt-2 text-xs leading-relaxed text-ink-500">
              {STORE_CONFIG.addressLine}, {STORE_CONFIG.city}, {STORE_CONFIG.state}{" "}
              {STORE_CONFIG.pincode}
              <br />
              Mon–Sat: {STORE_CONFIG.openingHours.monSat} · Sun: {STORE_CONFIG.openingHours.sun}
            </p>
            <p className="mt-3 text-xs font-medium text-ink">
              Call {STORE_CONFIG.phone} · {STORE_CONFIG.city} Workshop
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
