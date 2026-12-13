"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BadgeCheck, Search, Star, Trash2 } from "lucide-react";
import { api, apiMessage, apiWithMeta } from "@/lib/api";
import type { AdminReview } from "@/types";
import { formatDate } from "@/lib/utils";
import { PageHeader, AdminTable, thClass, tdClass, AdminBadge } from "@/components/admin/ui";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/States";
import { Pagination } from "@/components/ui/Pagination";

export default function AdminReviewsPage() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("pending");
  const [search, setSearch] = useState("");
  const [applied, setApplied] = useState("");
  const [page, setPage] = useState(1);

  const params = new URLSearchParams({ page: String(page), limit: "20" });
  if (status) params.set("status", status);
  if (applied) params.set("search", applied);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-reviews", params.toString()],
    queryFn: () => apiWithMeta<AdminReview[]>(`/admin/reviews?${params.toString()}`),
  });

  const moderate = useMutation({
    mutationFn: (input: { id: string; isApproved: boolean }) =>
      api(`/admin/reviews/${input.id}/moderate`, {
        method: "PATCH",
        body: JSON.stringify({ isApproved: input.isApproved }),
      }),
    onSuccess: () => {
      toast.success("Review updated");
      queryClient.invalidateQueries({ queryKey: ["admin-reviews"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
    },
    onError: (error) => toast.error(apiMessage(error)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api(`/admin/reviews/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Review deleted");
      queryClient.invalidateQueries({ queryKey: ["admin-reviews"] });
    },
    onError: (error) => toast.error(apiMessage(error)),
  });

  return (
    <div>
      <PageHeader
        eyebrow="Community"
        title="Reviews"
        description="Moderate customer reviews. Verified badges are assigned automatically from delivered orders."
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            setApplied(search.trim());
          }}
          className="flex h-9 flex-1 items-center gap-2 rounded-full border border-ink/15 bg-white px-3 sm:max-w-xs"
        >
          <Search className="h-3.5 w-3.5 text-ink-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Product, customer or text"
            className="h-full w-full bg-transparent text-xs outline-none"
          />
        </form>
        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          className="h-9 rounded-full border border-ink/15 bg-white px-3 text-xs font-medium"
        >
          <option value="">All reviews</option>
          <option value="pending">Pending approval</option>
          <option value="approved">Approved</option>
        </select>
        <span className="text-[11px] text-ink-400">{data?.meta?.total ?? 0} reviews</span>
      </div>

      {isLoading ? (
        <Skeleton className="h-80 rounded-2xl" />
      ) : (
        <>
          <AdminTable>
            <thead>
              <tr>
                <th className={thClass}>Product</th>
                <th className={thClass}>Customer</th>
                <th className={thClass}>Rating</th>
                <th className={thClass}>Review</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Date</th>
                <th className={thClass}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {(data?.data ?? []).map((review) => (
                <tr key={review.id} className="hover:bg-paper/50">
                  <td className={tdClass}>
                    <Link href={`/products/${review.product.slug}`} className="text-xs font-semibold text-ink hover:underline">
                      {review.product.name}
                    </Link>
                  </td>
                  <td className={tdClass}>
                    <p className="text-xs font-medium">{review.user.name}</p>
                    <p className="text-[10px] text-ink-400">{review.user.email}</p>
                  </td>
                  <td className={tdClass}>
                    <span className="flex items-center gap-1 text-xs font-semibold">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {review.rating}
                    </span>
                  </td>
                  <td className={`${tdClass} max-w-sm`}>
                    {review.title ? <p className="text-xs font-semibold">{review.title}</p> : null}
                    <p className="line-clamp-2 text-[11px] text-ink-500">{review.comment}</p>
                    {review.isVerifiedPurchase ? (
                      <span className="mt-1 flex items-center gap-1 text-[10px] text-emerald-700">
                        <BadgeCheck className="h-3 w-3" /> Verified
                      </span>
                    ) : null}
                  </td>
                  <td className={tdClass}>
                    <AdminBadge tone={review.isApproved ? "success" : "warning"}>
                      {review.isApproved ? "Approved" : "Pending"}
                    </AdminBadge>
                  </td>
                  <td className={tdClass}>{formatDate(review.createdAt)}</td>
                  <td className={tdClass}>
                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        variant={review.isApproved ? "outline" : "primary"}
                        onClick={() => moderate.mutate({ id: review.id, isApproved: !review.isApproved })}
                      >
                        {review.isApproved ? "Unapprove" : "Approve"}
                      </Button>
                      <button
                        onClick={() => {
                          if (confirm("Delete this review?")) remove.mutate(review.id);
                        }}
                        className="rounded-lg p-1.5 text-ink-400 hover:bg-rose-50 hover:text-rose-600"
                        aria-label="Delete review"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!data?.data.length ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-ink-400">
                    No reviews in this view.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </AdminTable>
          {data?.meta && data.meta.totalPages > 1 ? (
            <div className="mt-4">
              <Pagination page={data.meta.page} totalPages={data.meta.totalPages} onChange={setPage} />
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
