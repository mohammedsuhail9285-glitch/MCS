import type { Metadata } from "next";
import Link from "next/link";
import { FileText } from "lucide-react";
import { policies } from "@/constants/policies";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Policies",
  description: "Privacy, terms, shipping and returns policies for BUMSONTHESADDLE.",
  alternates: { canonical: "/policies" },
};

export default function PoliciesPage() {
  return (
    <div className="container-x py-10 lg:py-16">
      <div className="max-w-2xl">
        <p className="eyebrow">The fine print</p>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight">Store policies</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-500">
          Clear, readable policies for a bicycle shop. These are placeholder documents for a
          demonstration store and must be reviewed by the owner before going live.
        </p>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {policies.map((policy) => (
          <Link
            key={policy.slug}
            href={`/policies/${policy.slug}`}
            className="group rounded-3xl border border-ink/10 bg-white p-6 transition hover:shadow-card"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-paper">
              <FileText className="h-4 w-4" />
            </span>
            <h2 className="mt-4 font-display text-xl font-semibold tracking-tight">{policy.title}</h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-500">{policy.summary}</p>
            <p className="mt-3 text-[11px] font-medium text-ink-400">Updated {formatDate(policy.updated)}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
