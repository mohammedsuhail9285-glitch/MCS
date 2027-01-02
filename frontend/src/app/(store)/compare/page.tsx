"use client";

import Link from "next/link";
import Image from "next/image";
import { GitCompareArrows, ShoppingBag, Trash2, X } from "lucide-react";
import { useCompareStore } from "@/store/compare";
import { useMounted } from "@/hooks/useMounted";
import { formatINR } from "@/lib/utils";
import { EmptyState, Skeleton } from "@/components/ui/States";
import { StarRating } from "@/components/ui/StarRating";

export default function ComparePage() {
  const mounted = useMounted();
  const { items, remove, clear } = useCompareStore();

  if (!mounted) {
    return (
      <div className="container-x py-12">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="mt-8 h-80 w-full rounded-3xl" />
      </div>
    );
  }

  const rows: { label: string; render: (item: (typeof items)[number]) => React.ReactNode }[] = [
    {
      label: "Price",
      render: (item) => (
        <span className="font-semibold">
          {formatINR(item.price)}
          {item.compareAtPrice && item.compareAtPrice > item.price ? (
            <span className="ml-1 block text-[10px] font-normal text-ink-400 line-through">
              {formatINR(item.compareAtPrice)}
            </span>
          ) : null}
        </span>
      ),
    },
    { label: "Brand", render: (item) => item.brand },
    { label: "Category", render: (item) => item.category ?? "—" },
    { label: "Frame sizes / variants", render: (item) => item.variantsSummary || "Standard" },
    { label: "GST rate", render: (item) => `${item.gstRate ?? 5}% (MRP incl.)` },
    { label: "Frame material", render: (item) => item.material ?? "—" },
    { label: "Wheel size", render: (item) => item.wheelSize ?? "—" },
    { label: "Gears", render: (item) => (item.gearCount ? `${item.gearCount}-speed` : "Single speed") },
    { label: "Brakes", render: (item) => item.brakeType ?? "—" },
    { label: "Suspension", render: (item) => item.suspensionType ?? "—" },
    { label: "Weight", render: (item) => (item.weight ? `${item.weight} kg` : "—") },
    {
      label: "Availability",
      render: (item) =>
        item.inStock ? (
          <span className="font-medium text-emerald-700">In stock</span>
        ) : (
          <span className="font-medium text-rose-600">Out of stock</span>
        ),
    },
    {
      label: "Rating",
      render: (item) => <StarRating value={item.rating} />,
    },
  ];

  return (
    <div className="container-x py-8 lg:py-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Side by side</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            Compare bicycles
          </h1>
          <p className="mt-1 text-sm text-ink-400">Up to 3 bicycles. Specs update as you add more.</p>
        </div>
        {items.length > 0 ? (
          <button onClick={clear} className="text-sm font-medium text-ink-400 underline-offset-2 hover:text-ink hover:underline">
            Clear comparison
          </button>
        ) : null}
      </div>

      {items.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={<GitCompareArrows className="h-10 w-10" />}
            title="No bicycles to compare yet"
            description="Add up to three bicycles using the compare icon on any product card or product page."
            action={
              <Link href="/products" className="btn-primary">
                Browse bicycles
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-3xl border border-ink/10 bg-white">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 w-36 bg-white p-4 text-left align-bottom text-xs font-semibold uppercase tracking-wide text-ink-400">
                  Bicycle
                </th>
                {items.map((item) => (
                  <th key={item.id} className="min-w-[190px] border-l border-ink/5 p-4 text-left align-top">
                    <div className="relative">
                      <button
                        onClick={() => remove(item.id)}
                        className="absolute right-0 top-0 rounded-full bg-paper p-1.5 text-ink-400 hover:text-rose-600"
                        aria-label={`Remove ${item.name} from comparison`}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                      <Link href={`/products/${item.slug}`} className="block">
                        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-paper">
                          {item.image ? (
                            <Image src={item.image} alt={item.name} fill sizes="180px" className="object-contain p-2" />
                          ) : null}
                        </div>
                        <p className="mt-2 pr-6 font-display text-sm font-semibold leading-snug">{item.name}</p>
                      </Link>
                      <Link
                        href={`/products/${item.slug}`}
                        className="mt-2 flex h-8 items-center justify-center gap-1.5 rounded-full bg-ink text-[11px] font-semibold text-paper"
                      >
                        <ShoppingBag className="h-3 w-3" /> Choose options
                      </Link>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={row.label} className={index % 2 ? "bg-paper/50" : ""}>
                  <th className="sticky left-0 z-10 bg-inherit p-4 text-left text-xs font-semibold uppercase tracking-wide text-ink-400">
                    {row.label}
                  </th>
                  {items.map((item) => (
                    <td key={item.id} className="border-l border-ink/5 p-4 align-top text-[13px] text-ink-600">
                      {row.render(item)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {items.length > 0 ? (
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/products" className="btn-outline">
            <ShoppingBag className="h-4 w-4" /> Add another bicycle
          </Link>
          <Link href="/cart" className="btn-primary">
            Go to cart
          </Link>
        </div>
      ) : null}
    </div>
  );
}
