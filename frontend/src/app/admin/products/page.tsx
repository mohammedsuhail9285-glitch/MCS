"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { api, apiMessage, apiWithMeta } from "@/lib/api";
import type { Product } from "@/types";
import { formatINR } from "@/lib/utils";
import { PageHeader, AdminTable, thClass, tdClass, AdminBadge } from "@/components/admin/ui";
import { Pagination } from "@/components/ui/Pagination";
import { Skeleton } from "@/components/ui/States";

export default function AdminProductsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const query = new URLSearchParams({ page: String(page), limit: "20" });
  if (appliedSearch) query.set("search", appliedSearch);
  if (status) query.set("status", status);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-products", query.toString()],
    queryFn: () => apiWithMeta<Product[]>(`/admin/products?${query.toString()}`),
  });

  const toggle = useMutation({
    mutationFn: (product: Product) =>
      api(`/admin/products/${product.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !product.isActive }),
      }),
    onSuccess: () => {
      toast.success("Product availability updated");
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
    },
    onError: (error) => toast.error(apiMessage(error)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api(`/admin/products/${id}`, { method: "DELETE" }),
    onSuccess: (result) => {
      const message =
        (result as { archived?: boolean } | null)?.archived
          ? "Product has order history and was archived"
          : "Product deleted";
      toast.success(message);
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
    },
    onError: (error) => toast.error(apiMessage(error)),
  });

  const products = data?.data ?? [];
  const meta = data?.meta;

  return (
    <div>
      <PageHeader
        eyebrow="Catalog"
        title="Products"
        description="Create, edit, archive and price every bicycle in the store."
        actions={
          <Link href="/admin/products/create" className="btn-primary h-9 px-4 text-xs">
            <Plus className="h-4 w-4" /> Add bicycle
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            setAppliedSearch(search.trim());
          }}
          className="flex h-9 flex-1 items-center gap-2 rounded-full border border-ink/15 bg-white px-3 sm:max-w-xs"
        >
          <Search className="h-3.5 w-3.5 text-ink-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, SKU or brand"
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
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>

        <span className="text-[11px] text-ink-400">{meta?.total ?? 0} products</span>
      </div>

      {isLoading ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : (
        <>
          <AdminTable>
            <thead>
              <tr>
                <th className={thClass}>Bicycle</th>
                <th className={thClass}>Category</th>
                <th className={thClass}>Price</th>
                <th className={thClass}>Stock</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Flags</th>
                <th className={thClass}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id} className="hover:bg-paper/50">
                  <td className={tdClass}>
                    <div className="flex items-center gap-3">
                      <div className="relative h-11 w-14 shrink-0 overflow-hidden rounded-lg bg-paper">
                        {product.images[0] ? (
                          <Image src={product.images[0].url} alt="" fill sizes="56px" className="object-cover" />
                        ) : null}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-ink">{product.name}</p>
                        <p className="text-[10px] text-ink-400">
                          {product.brand} · {product.sku}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className={tdClass}>{product.category?.name ?? "—"}</td>
                  <td className={tdClass}>
                    <p className="font-semibold text-ink">{formatINR(product.price)}</p>
                    {product.compareAtPrice ? (
                      <p className="text-[10px] text-ink-400 line-through">{formatINR(product.compareAtPrice)}</p>
                    ) : null}
                  </td>
                  <td className={tdClass}>
                    <span className={product.totalStock <= 3 ? "font-semibold text-amber-700" : ""}>
                      {product.totalStock}
                    </span>
                    <span className="text-[10px] text-ink-400"> across {product.variants.length}</span>
                  </td>
                  <td className={tdClass}>
                    <AdminBadge tone={product.isActive ? "success" : "neutral"}>
                      {product.isActive ? "Active" : "Inactive"}
                    </AdminBadge>
                  </td>
                  <td className={tdClass}>
                    <div className="flex flex-wrap gap-1">
                      {product.isFeatured ? <AdminBadge tone="lime">Featured</AdminBadge> : null}
                      {product.isNewArrival ? <AdminBadge>New</AdminBadge> : null}
                      {product.isBestseller ? <AdminBadge>Best</AdminBadge> : null}
                    </div>
                  </td>
                  <td className={tdClass}>
                    <div className="flex items-center gap-1">
                      <Link
                        href={`/admin/products/${product.id}`}
                        className="rounded-lg p-1.5 text-ink-400 hover:bg-ink/[0.05] hover:text-ink"
                        aria-label="Edit product"
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                      <button
                        onClick={() => toggle.mutate(product)}
                        className="rounded-lg px-2 py-1 text-[10px] font-semibold text-ink-500 hover:bg-ink/[0.05]"
                      >
                        {product.isActive ? "Deactivate" : "Activate"}
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Delete ${product.name}? Products with order history are archived instead.`)) {
                            remove.mutate(product.id);
                          }
                        }}
                        className="rounded-lg p-1.5 text-ink-400 hover:bg-rose-50 hover:text-rose-600"
                        aria-label="Delete product"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!products.length ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-ink-400">
                    No products match your filters.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </AdminTable>

          {meta && meta.totalPages > 1 ? (
            <div className="mt-4">
              <Pagination page={meta.page} totalPages={meta.totalPages} onChange={setPage} />
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
