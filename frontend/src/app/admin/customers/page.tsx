"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Eye, Search } from "lucide-react";
import { api, apiMessage, apiWithMeta } from "@/lib/api";
import type { Order, CustomerSummary } from "@/types";
import { formatDate, formatINR, orderStatusTone } from "@/lib/utils";
import { PageHeader, AdminTable, thClass, tdClass, AdminBadge } from "@/components/admin/ui";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/States";
import { Pagination } from "@/components/ui/Pagination";

interface CustomerDetail {
  customer: CustomerSummary & {
    addresses: {
      id: string;
      label: string | null;
      fullName: string;
      phone: string;
      addressLine1: string;
      addressLine2: string | null;
      city: string;
      state: string;
      postalCode: string;
      country: string;
      isDefault: boolean;
    }[];
  };
  orders: Order[];
}

interface CustomerRow extends CustomerSummary {}

export default function AdminCustomersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [applied, setApplied] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<CustomerRow | null>(null);

  const params = new URLSearchParams({ page: String(page), limit: "20" });
  if (applied) params.set("search", applied);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-customers", params.toString()],
    queryFn: () => apiWithMeta<CustomerRow[]>(`/admin/customers?${params.toString()}`),
  });

  const { data: detail, isLoading: detailLoading } = useQuery<CustomerDetail>({
    queryKey: ["admin-customer", selected?.id],
    queryFn: () => api<CustomerDetail>(`/admin/customers/${selected!.id}`),
    enabled: Boolean(selected),
  });

  const toggleActive = useMutation({
    mutationFn: (customer: CustomerRow) =>
      api(`/admin/customers/${customer.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !customer.isActive }),
      }),
    onSuccess: () => {
      toast.success("Customer updated");
      queryClient.invalidateQueries({ queryKey: ["admin-customers"] });
      setSelected(null);
    },
    onError: (error) => toast.error(apiMessage(error)),
  });

  return (
    <div>
      <PageHeader
        eyebrow="People"
        title="Customers"
        description="View customer profiles, order history and lifetime spend. Only administrators can access this data."
      />

      <div className="mb-4 flex items-center gap-2">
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
            placeholder="Name, email or phone"
            className="h-full w-full bg-transparent text-xs outline-none"
          />
        </form>
        <span className="text-[11px] text-ink-400">{data?.meta?.total ?? 0} customers</span>
      </div>

      {isLoading ? (
        <Skeleton className="h-80 rounded-2xl" />
      ) : (
        <>
          <AdminTable>
            <thead>
              <tr>
                <th className={thClass}>Customer</th>
                <th className={thClass}>Phone</th>
                <th className={thClass}>Orders</th>
                <th className={thClass}>Total spent</th>
                <th className={thClass}>Joined</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {(data?.data ?? []).map((customer) => (
                <tr key={customer.id} className="hover:bg-paper/50">
                  <td className={tdClass}>
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-[10px] font-bold text-lime">
                        {customer.name.charAt(0)}
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-ink">{customer.name}</p>
                        <p className="text-[10px] text-ink-400">{customer.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className={tdClass}>{customer.phone ?? "—"}</td>
                  <td className={tdClass}>{customer.orderCount}</td>
                  <td className={`${tdClass} font-semibold`}>{formatINR(customer.totalSpent)}</td>
                  <td className={tdClass}>{formatDate(customer.createdAt)}</td>
                  <td className={tdClass}>
                    <AdminBadge tone={customer.isActive ? "success" : "danger"}>
                      {customer.isActive ? "Active" : "Disabled"}
                    </AdminBadge>
                  </td>
                  <td className={tdClass}>
                    <button
                      onClick={() => setSelected(customer)}
                      className="flex items-center gap-1 rounded-lg p-1.5 text-[11px] font-semibold text-ink-500 hover:bg-ink/[0.05]"
                    >
                      <Eye className="h-3.5 w-3.5" /> View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </AdminTable>
          {data?.meta && data.meta.totalPages > 1 ? (
            <div className="mt-4">
              <Pagination page={data.meta.page} totalPages={data.meta.totalPages} onChange={setPage} />
            </div>
          ) : null}
        </>
      )}

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="Customer details" className="max-w-2xl">
        {detailLoading || !detail ? (
          <Skeleton className="h-72 rounded-2xl" />
        ) : (
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-display text-xl font-semibold">{detail.customer.name}</p>
                <p className="text-xs text-ink-400">{detail.customer.email}</p>
                <p className="text-xs text-ink-400">{detail.customer.phone ?? "No phone"}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-wide text-ink-400">Total spent</p>
                <p className="font-display text-lg font-semibold">{formatINR(detail.customer.totalSpent)}</p>
                <p className="text-[10px] text-ink-400">{detail.customer.orderCount} orders</p>
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-paper p-3">
                <p className="text-[10px] font-bold uppercase tracking-wide text-ink-400">Joined</p>
                <p className="mt-1 text-xs">{formatDate(detail.customer.createdAt)}</p>
                <p className="mt-2 text-[10px] font-bold uppercase tracking-wide text-ink-400">Last login</p>
                <p className="mt-1 text-xs">{detail.customer.lastLoginAt ? formatDate(detail.customer.lastLoginAt, true) : "Never"}</p>
              </div>
              <div className="rounded-xl bg-paper p-3">
                <p className="text-[10px] font-bold uppercase tracking-wide text-ink-400">Default address</p>
                {detail.customer.addresses.find((address) => address.isDefault) ?? detail.customer.addresses[0] ? (
                  (() => {
                    const address =
                      detail.customer.addresses.find((item) => item.isDefault) ?? detail.customer.addresses[0];
                    return (
                      <p className="mt-1 text-[11px] leading-relaxed">
                        {address.fullName}
                        <br />
                        {address.addressLine1}, {address.city}
                        <br />
                        {address.state} {address.postalCode}
                      </p>
                    );
                  })()
                ) : (
                  <p className="mt-1 text-[11px] text-ink-400">No address saved</p>
                )}
              </div>
            </div>

            <p className="mt-4 text-[10px] font-bold uppercase tracking-wide text-ink-400">Recent orders</p>
            <div className="mt-2 max-h-64 overflow-y-auto rounded-xl border border-ink/10">
              <table className="w-full text-xs">
                <tbody>
                  {detail.orders.map((order) => (
                    <tr key={order.id} className="border-b border-ink/5 last:border-0">
                      <td className="px-3 py-2">
                        <Link href={`/admin/orders/${order.id}`} className="font-semibold hover:underline">
                          {order.orderNumber}
                        </Link>
                        <p className="text-[10px] text-ink-400">{formatDate(order.createdAt)}</p>
                      </td>
                      <td className="px-3 py-2">
                        <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${orderStatusTone(order.status)}`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right font-semibold">{formatINR(order.total)}</td>
                    </tr>
                  ))}
                  {!detail.orders.length ? (
                    <tr>
                      <td className="px-3 py-6 text-center text-ink-400" colSpan={3}>
                        No orders yet.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex gap-2">
              <Button
                size="sm"
                variant={detail.customer.isActive ? "danger" : "primary"}
                onClick={() => toggleActive.mutate(selected!)}
                loading={toggleActive.isPending}
              >
                {detail.customer.isActive ? "Disable customer" : "Enable customer"}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setSelected(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
