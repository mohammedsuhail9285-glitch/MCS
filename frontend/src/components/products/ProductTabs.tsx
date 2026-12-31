"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { BadgeCheck, MessageSquare, Star } from "lucide-react";
import type { Product, ReviewSummaryData } from "@/types";
import { api, apiMessage } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { reviewSchema, type ReviewValues } from "@/lib/validators";
import { useMe } from "@/hooks/useAuth";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { StarRating } from "@/components/ui/StarRating";
import { EmptyState } from "@/components/ui/States";

const tabs = [
  { id: "overview", label: "Overview" },
  { id: "specs", label: "Specifications" },
  { id: "reviews", label: "Reviews" },
] as const;

export function ProductTabs({
  product,
  initialReviews,
}: {
  product: Product;
  initialReviews: ReviewSummaryData;
}) {
  const [tab, setTab] = useState<(typeof tabs)[number]["id"]>("overview");
  const { data: user } = useMe();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data } = useQuery<ReviewSummaryData>({
    queryKey: ["reviews", product.id],
    queryFn: () => api<ReviewSummaryData>(`/reviews/product/${product.id}`),
    initialData: initialReviews,
    staleTime: 60_000,
  });

  const summary = data?.summary ?? initialReviews.summary;

  const specs = [
    { label: "Brand", value: product.brand },
    { label: "Category", value: product.category?.name },
    { label: "Frame material", value: product.material },
    { label: "Wheel size", value: product.wheelSize },
    { label: "Gears", value: product.gearCount ? `${product.gearCount}-speed` : "Single speed" },
    { label: "Brakes", value: product.brakeType },
    { label: "Suspension", value: product.suspensionType },
    { label: "Weight", value: product.weight ? `${product.weight} kg` : null },
    { label: "Available sizes", value: product.variants.map((v) => v.size).filter((v, i, arr) => arr.indexOf(v) === i).join(", ") },
    { label: "Available colours", value: product.variants.map((v) => v.color).filter((v, i, arr) => arr.indexOf(v) === i).join(", ") },
    { label: "SKU", value: product.sku },
  ].filter((spec) => spec.value);

  return (
    <div id="reviews" className="mt-16 border-t border-ink/10 pt-8">
      <div className="flex gap-1 overflow-x-auto border-b border-ink/10">
        {tabs.map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className={`relative whitespace-nowrap px-4 py-3 text-sm font-semibold transition ${
              tab === item.id ? "text-ink" : "text-ink-400 hover:text-ink"
            }`}
          >
            {item.label}
            {item.id === "reviews" ? (
              <span className="ml-1 text-[11px] font-normal text-ink-400">({summary.count})</span>
            ) : null}
            {tab === item.id ? <span className="absolute inset-x-3 -bottom-px h-0.5 bg-ink" /> : null}
          </button>
        ))}
      </div>

      <div className="py-8">
        {tab === "overview" ? (
          <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
            <div className="prose-cadence max-w-2xl">
              {product.description?.split("\n\n").map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
              <h2>Made for the way you ride</h2>
              <p>
                Every Maharaja Cycle Stores bicycle is assembled and checked by our Pollachi workshop before pickup or dispatch. If
                you are between sizes, or unsure about gearing for your terrain, talk to us — we
                would rather get it right the first time.
              </p>
            </div>
            <div className="rounded-3xl bg-white p-6">
              <p className="eyebrow">At a glance</p>
              <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
                {[
                  { label: "Wheel size", value: product.wheelSize },
                  { label: "Frame", value: product.material },
                  { label: "Gears", value: product.gearCount ? `${product.gearCount}-speed` : "1" },
                  { label: "Brakes", value: product.brakeType },
                  { label: "Suspension", value: product.suspensionType },
                  { label: "Weight", value: product.weight ? `${product.weight} kg` : "—" },
                ].map((item) => (
                  <div key={item.label}>
                    <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-400">
                      {item.label}
                    </dt>
                    <dd className="mt-1 text-[13px] font-medium text-ink-700">{item.value || "—"}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        ) : null}

        {tab === "specs" ? (
          <div className="max-w-3xl overflow-hidden rounded-2xl border border-ink/10 bg-white">
            <table className="w-full text-sm">
              <tbody>
                {specs.map((spec, index) => (
                  <tr key={spec.label} className={index % 2 ? "bg-paper/60" : ""}>
                    <th className="w-1/3 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-400">
                      {spec.label}
                    </th>
                    <td className="px-4 py-3 text-ink-700">{spec.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        {tab === "reviews" ? (
          <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
            <div>
              <div className="rounded-3xl bg-white p-6 text-center">
                <p className="font-display text-5xl font-semibold">{summary.average.toFixed(1)}</p>
                <StarRating value={summary.average} showValue={false} size="md" className="mt-2 justify-center" />
                <p className="mt-1 text-xs text-ink-400">
                  Based on {summary.count} review{summary.count === 1 ? "" : "s"}
                </p>
                <div className="mt-4 space-y-1.5">
                  {summary.distribution.map((row) => (
                    <div key={row.star} className="flex items-center gap-2 text-[11px]">
                      <span className="w-3 text-ink-500">{row.star}</span>
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/[0.07]">
                        <div
                          className="h-full rounded-full bg-amber-400"
                          style={{ width: `${summary.count ? (row.count / summary.count) * 100 : 0}%` }}
                        />
                      </div>
                      <span className="w-4 text-right text-ink-400">{row.count}</span>
                    </div>
                  ))}
                </div>
              </div>
              <ReviewForm
                productId={product.id}
                canReview={Boolean(user)}
                onLogin={() => router.push(`/account/login?next=/products/${product.slug}`)}
                onSubmitted={() => queryClient.invalidateQueries({ queryKey: ["reviews", product.id] })}
              />
            </div>

            <div>
              {data?.reviews.length ? (
                <ul className="space-y-4">
                  {data.reviews.map((review) => (
                    <li key={review.id} className="rounded-2xl border border-ink/10 bg-white p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-xs font-bold text-lime">
                            {review.author.charAt(0)}
                          </span>
                          <div>
                            <p className="text-sm font-semibold">{review.author}</p>
                            <p className="text-[11px] text-ink-400">{formatDate(review.createdAt)}</p>
                          </div>
                        </div>
                        <StarRating value={review.rating} showValue={false} />
                      </div>
                      {review.title ? <p className="mt-3 text-sm font-semibold">{review.title}</p> : null}
                      <p className="mt-1 text-sm leading-relaxed text-ink-600">{review.comment}</p>
                      {review.isVerifiedPurchase ? (
                        <p className="mt-3 flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                          <BadgeCheck className="h-3.5 w-3.5" /> Verified purchase
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  icon={<MessageSquare className="h-8 w-8" />}
                  title="No reviews yet"
                  description="Be the first to share how this bicycle rides. Reviews are verified when we can match them to a delivered order."
                />
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function ReviewForm({
  productId,
  canReview,
  onLogin,
  onSubmitted,
}: {
  productId: string;
  canReview: boolean;
  onLogin: () => void;
  onSubmitted: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ReviewValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 5, title: "", comment: "" },
  });

  if (!canReview) {
    return (
      <div className="mt-4 rounded-2xl border border-dashed border-ink/20 p-4 text-center">
        <p className="text-xs text-ink-500">Bought this bicycle? Sign in to write a review.</p>
        <button onClick={onLogin} className="mt-2 text-xs font-semibold underline">
          Sign in to review
        </button>
      </div>
    );
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="mt-4 w-full rounded-full border border-ink/15 py-3 text-xs font-semibold transition hover:border-ink"
      >
        Write a review
      </button>
    );
  }

  const onSubmit = async (values: ReviewValues) => {
    try {
      await api("/reviews", {
        method: "POST",
        body: JSON.stringify({ ...values, productId }),
      });
      toast.success("Thanks — your review has been submitted");
      reset({ rating: 5, title: "", comment: "" });
      setRating(5);
      setOpen(false);
      onSubmitted();
    } catch (error) {
      toast.error(apiMessage(error));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mt-4 rounded-2xl border border-ink/10 bg-white p-4">
      <p className="text-sm font-semibold">Share your ride</p>
      <div className="mt-2 flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => {
              setRating(star);
              setValue("rating", star);
            }}
            aria-label={`${star} star${star === 1 ? "" : "s"}`}
          >
            <Star
              className={`h-6 w-6 ${star <= rating ? "fill-amber-400 text-amber-400" : "fill-ink/10 text-ink/10"}`}
            />
          </button>
        ))}
      </div>
      <input type="hidden" {...register("rating", { valueAsNumber: true })} />
      <div className="mt-3 space-y-2">
        <Input placeholder="Review title (optional)" {...register("title")} error={errors.title?.message} />
        <Textarea
          placeholder="How does it ride? What terrain did you use it on?"
          rows={3}
          {...register("comment")}
          error={errors.comment?.message}
        />
      </div>
      <div className="mt-3 flex gap-2">
        <Button type="submit" size="sm" loading={isSubmitting}>
          Submit review
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
      <p className="mt-2 text-[10px] text-ink-400">
        Reviews marked verified come from a delivered order. One review per bicycle.
      </p>
    </form>
  );
}
