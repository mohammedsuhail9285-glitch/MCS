"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ShieldCheck, Truck, RotateCcw } from "lucide-react";

export function AuthShell({
  eyebrow,
  title,
  subtitle,
  children,
  footer,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="container-x py-10 lg:py-16">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-ink/10 bg-white shadow-[0_24px_60px_-28px_rgba(11,15,14,0.18)] lg:grid-cols-[0.95fr_1.05fr]">
        <div className="relative hidden min-h-[600px] bg-ink lg:block">
          <Image
            src="/images/banners/auth-cycling.jpg"
            alt="Maharaja Cycle Stores studio road bicycle"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 45vw"
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/35 to-ink/20" />
          <div className="absolute inset-x-0 top-0 flex items-center justify-between p-8">
            <Link href="/" className="text-xs font-black uppercase tracking-[0.18em] text-white">
              Maharaja Cycle Stores
            </Link>
            <span className="rounded-full border border-white/20 bg-black/30 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/80 backdrop-blur-sm">
              Since 2006
            </span>
          </div>
          <div className="absolute inset-x-0 bottom-0 p-8 text-paper">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-lime">
              Rider Account
            </p>
            <p className="mt-2.5 font-display text-2xl font-semibold leading-tight text-white">
              Precision bicycles, built and tuned by riders.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-white/70">
              Track orders, manage saved delivery addresses, and access faster checkout across every device.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-medium text-white/90 backdrop-blur-sm">
                <ShieldCheck className="h-3.5 w-3.5 text-lime" /> Workshop Checked
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-medium text-white/90 backdrop-blur-sm">
                <Truck className="h-3.5 w-3.5 text-lime" /> Free Shipping ₹1,499+
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-medium text-white/90 backdrop-blur-sm">
                <RotateCcw className="h-3.5 w-3.5 text-lime" /> 30-Day Returns
              </span>
            </div>
          </div>
        </div>
        <div className="flex flex-col justify-center p-7 sm:p-10 lg:p-12">
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink">
              {title}
            </h1>
            {subtitle ? <p className="mt-2 text-sm leading-relaxed text-ink-500">{subtitle}</p> : null}
          </div>
          <div className="mt-7">{children}</div>
          {footer ? (
            <div className="mt-6 border-t border-ink/10 pt-5 text-sm text-ink-500">{footer}</div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
