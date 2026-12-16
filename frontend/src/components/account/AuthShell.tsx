"use client";

import Image from "next/image";
import type { ReactNode } from "react";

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
      <div className="mx-auto grid max-w-4xl overflow-hidden rounded-3xl border border-ink/10 bg-white lg:grid-cols-[0.95fr_1.05fr]">
        <div className="relative hidden min-h-[560px] lg:block">
          <Image
            src="/images/banners/workshop.jpg"
            alt="BUMSONTHESADDLE workshop"
            fill
            sizes="45vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/30 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-8 text-paper">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-lime">
              The Bumsonthesaddle workshop
            </p>
            <p className="mt-3 font-display text-2xl font-semibold leading-tight">
              Bicycles built by people who actually ride them.
            </p>
            <p className="mt-2 text-xs text-paper/60">
              Your account keeps orders, addresses and wishlists in one place.
            </p>
          </div>
        </div>
        <div className="p-6 sm:p-10">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">{title}</h1>
          {subtitle ? <p className="mt-2 text-sm text-ink-500">{subtitle}</p> : null}
          <div className="mt-6">{children}</div>
          {footer ? <div className="mt-5 text-sm text-ink-500">{footer}</div> : null}
        </div>
      </div>
    </div>
  );
}
