import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { getPolicy, policies } from "@/constants/policies";
import { formatDate } from "@/lib/utils";

export function generateStaticParams() {
  return policies.map((policy) => ({ slug: policy.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const policy = getPolicy(params.slug);
  if (!policy) return { title: "Policy not found" };
  return {
    title: policy.title,
    description: policy.summary,
    alternates: { canonical: `/policies/${policy.slug}` },
  };
}

export default function PolicyPage({ params }: { params: { slug: string } }) {
  const policy = getPolicy(params.slug);
  if (!policy) notFound();

  return (
    <div className="container-x py-10 lg:py-16">
      <nav className="flex items-center gap-1.5 text-[11px] text-ink-400" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">
          Home
        </Link>
        <ChevronRight className="h-3 w-3" />
        <Link href="/policies" className="hover:text-ink">
          Policies
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-ink-600">{policy.title}</span>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-[260px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <p className="eyebrow">Policies</p>
          <nav className="mt-3 space-y-1">
            {policies.map((item) => (
              <Link
                key={item.slug}
                href={`/policies/${item.slug}`}
                className={`block rounded-xl px-3 py-2 text-sm transition ${
                  item.slug === policy.slug
                    ? "bg-ink font-semibold text-paper"
                    : "text-ink-600 hover:bg-ink/[0.05]"
                }`}
              >
                {item.title}
              </Link>
            ))}
          </nav>
          <div className="mt-4 rounded-2xl border border-ink/10 bg-white p-4 text-[11px] text-ink-500">
            Questions about this policy?{" "}
            <Link href="/contact" className="font-semibold underline">
              Contact us
            </Link>
            .
          </div>
        </aside>

        <article className="max-w-3xl">
          <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">{policy.title}</h1>
          <p className="mt-2 text-xs text-ink-400">
            Last updated {formatDate(policy.updated)} · Placeholder document
          </p>
          <p className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
            This is demonstration policy content for a fictional shop. It is not legal advice. The
            business owner must replace it with reviewed terms, real contact details and accurate
            statutory disclosures before accepting real orders.
          </p>

          <div className="prose-cadence mt-8">
            {policy.sections.map((section) => (
              <section key={section.heading}>
                <h2>{section.heading}</h2>
                {section.body.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </section>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
}
