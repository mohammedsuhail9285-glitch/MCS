"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { apiWithMeta } from "@/lib/api";
import type { Order } from "@/types";
import { formatDate, formatINR, orderStatusTone } from "@/lib/utils";
import { PageHeader, AdminTable, thClass, tdClass, AdminBadge } from "@/components/admin/ui";
import { Pagination } from "@/components/ui/Pagination";
import { Skeleton } from "@/components/ui/States";

const statuses = ["", "PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"];

export default function AdminOrdersPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [search, setSearch] = useState("");
  const [applied, setApplied] = useState("");

  const params = new URLSearchParams({ page: String(page), limit: "20" });
  if (status) params.set("status", status);
  if (paymentStatus) params.set("paymentStatus", paymentStatus);
  if (applied) params.set("search", applied);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-orders", params.toString()],
    queryFn: () => apiWithMeta<Order[]>(`/admin/orders?${params.toString()}`),
  });

  const orders = data?.data ?? [];

  return (
    <div>
      <PageHeader
        eyebrow="Operations"
        title="Orders"
        description="Search, filter and process orders. Status changes follow a documented transition flow and are logged."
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
            placeholder="Order number, name or email"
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
          {statuses.map((value) => (
            <option key={value} value={value}>
              {value || "All order statuses"}
            </option>
          ))}
        </select>
        <select
          value={paymentStatus}
          onChange={(event) => {
            setPaymentStatus(event.target.value);
            setPage(1);
          }}
          className="h-9 rounded-full border border-ink/15 bg-white px-3 text-xs font-medium"
        >
          <option value="">All payments</option>
          {["PENDING", "AUTHORIZED", "PAID", "FAILED", "REFUNDED"].map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
        <span className="text-[11px] text-ink-400">{data?.meta?.total ?? 0} orders</span>
      </div>

      {isLoading ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : (
        <>
          <AdminTable>
            <thead>
              <tr>
                <th className={thClass}>Order</th>
                <th className={thClass}>Customer</th>
                <th className={thClass}>Items</th>
                <th className={thClass}>Total</th>
                <th className={thClass}>Payment</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Placed</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-paper/50">
                  <td className={tdClass}>
                    <Link href={`/admin/orders/${order.id}`} className="font-semibold text-ink hover:underline">
                      {order.orderNumber}
                    </Link>
                    <p className="text-[10px] text-ink-400">{order.deliveryMethod} delivery</p>
                  </td>
                  <td className={tdClass}>
                    <p className="font-medium text-ink-700">{order.customer?.name ?? order.shippingAddress.fullName}</p>
                    <p className="text-[10px] text-ink-400">{order.customer?.email}</p>
                  </td>
                  <td className={tdClass}>{order.items.reduce((sum, item) => sum + item.quantity, 0)}</td>
                  <td className={`${tdClass} font-semibold`}>{formatINR(order.total)}</td>
                  <td className={tdClass}>
                    <AdminBadge
                      tone={
                        order.paymentStatus === "PAID"
                          ? "success"
                          : order.paymentStatus === "FAILED"
                            ? "danger"
                            : "warning"
                      }
                    >
                      {order.paymentMethod === "COD" ? "COD" : "RZP"} · {order.paymentStatus}
                    </AdminBadge>
                  </td>
                  <td className={tdClass}>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${orderStatusTone(order.status)}`}>
                      {order.status}
                    </span>
                  </td>
                  <td className={tdClass}>{formatDate(order.createdAt, true)}</td>
                </tr>
              ))}
              {!orders.length ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-ink-400">
                    No orders match those filters.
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
