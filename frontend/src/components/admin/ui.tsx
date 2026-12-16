import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {description ? <p className="mt-1 max-w-2xl text-sm text-ink-500">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: ReactNode;
  tone?: "default" | "dark" | "lime";
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-ink/10 p-4",
        tone === "dark" ? "bg-ink text-paper" : tone === "lime" ? "border-lime-400 bg-lime/40" : "bg-white",
      )}
    >
      <div className="flex items-start justify-between">
        <p
          className={cn(
            "text-[10px] font-bold uppercase tracking-[0.16em]",
            tone === "dark" ? "text-paper/50" : "text-ink-400",
          )}
        >
          {label}
        </p>
        {icon ? (
          <span className={tone === "dark" ? "text-lime" : "text-ink-300"}>{icon}</span>
        ) : null}
      </div>
      <p className="mt-2 font-display text-2xl font-semibold tracking-tight">{value}</p>
      {hint ? (
        <p className={cn("mt-1 text-[11px]", tone === "dark" ? "text-paper/50" : "text-ink-400")}>{hint}</p>
      ) : null}
    </div>
  );
}

export function AdminTable({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("overflow-x-auto rounded-2xl border border-ink/10 bg-white", className)}>
      <table className="w-full min-w-[720px] border-collapse text-left text-sm">{children}</table>
    </div>
  );
}

export const thClass =
  "border-b border-ink/10 px-4 py-3 text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400";
export const tdClass = "border-b border-ink/5 px-4 py-3 align-middle text-[13px] text-ink-600";

export function AdminBadge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "success" | "warning" | "danger" | "lime";
}) {
  const tones = {
    neutral: "bg-ink/[0.06] text-ink-600",
    success: "bg-emerald-100 text-emerald-800",
    warning: "bg-amber-100 text-amber-900",
    danger: "bg-rose-100 text-rose-700",
    lime: "bg-lime text-ink",
  };
  return (
    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide", tones[tone])}>
      {children}
    </span>
  );
}
