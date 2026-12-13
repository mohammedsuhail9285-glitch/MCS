"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;

  const pages: (number | "…")[] = [];
  const push = (value: number | "…") => pages.push(value);
  const windowStart = Math.max(2, page - 1);
  const windowEnd = Math.min(totalPages - 1, page + 1);

  push(1);
  if (windowStart > 2) push("…");
  for (let p = windowStart; p <= windowEnd; p += 1) push(p);
  if (windowEnd < totalPages - 1) push("…");
  push(totalPages);

  return (
    <nav className="flex items-center justify-center gap-1.5" aria-label="Pagination">
      <button
        onClick={() => onChange(Math.max(1, page - 1))}
        disabled={page === 1}
        className="flex h-9 w-9 items-center justify-center rounded-full border border-ink/15 text-ink transition hover:border-ink disabled:opacity-40"
        aria-label="Previous page"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      {pages.map((value, index) =>
        value === "…" ? (
          <span key={`ellipsis-${index}`} className="px-1 text-ink-400">
            …
          </span>
        ) : (
          <button
            key={value}
            onClick={() => onChange(value)}
            aria-current={value === page ? "page" : undefined}
            className={cn(
              "h-9 min-w-9 rounded-full px-2 text-sm font-semibold transition",
              value === page ? "bg-ink text-paper" : "text-ink-600 hover:bg-ink/[0.06]",
            )}
          >
            {value}
          </button>
        ),
      )}
      <button
        onClick={() => onChange(Math.min(totalPages, page + 1))}
        disabled={page === totalPages}
        className="flex h-9 w-9 items-center justify-center rounded-full border border-ink/15 text-ink transition hover:border-ink disabled:opacity-40"
        aria-label="Next page"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}
