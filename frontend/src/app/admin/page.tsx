"use client";

import Link from "next/link";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  IndianRupee,
  Package,
  ShoppingBag,
  Star,
  Users,
} from "lucide-react";
import { api } from "@/lib/api";
import type { DashboardData } from "@/types";
import { formatDate, formatINR, orderStatusTone } from "@/lib/utils";
import { PageHeader, StatCard, AdminTable, thClass, tdClass, AdminBadge } from "@/components/admin/ui";
import { Skeleton } from "@/components/ui/States";

function Sparkline({ data }: { data: { date: string; revenue: number }[] }) {
  const values = data.map((point) => point.revenue);
  const max = Math.max(...values, 1);
  const width = 640;
  const height = 120;
  const step = data.length > 1 ? width / (data.length - 1) : width;
  const points = data
    .map((point, index) => `${index * step},${height - (point.revenue / max) * (height - 12) - 6}`)
    .join(" ");

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="mt-4 h-28 w-full" role="img" aria-label="Revenue over the last 30 days">
      <defs>
        <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#D8FF3E" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#D8FF3E" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={`0,${height} ${points} ${width},${height}`} fill="url(#rev)" />
      <polyline points={points} fill="none" stroke="#D8FF3E" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export default function AdminDashboardPage() {
  const { data, isLoading } = useQuery<DashboardData>({
    queryKey: ["admin-dashboard"],
    queryFn: () => api<DashboardData>("/admin/dashboard"),
    refetchInterval: 60_000,
  });

  if (isLoading || !data) {
    return (
      <div>
        <Skeleton className="h-10 w-72" />
        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="mt-4 h-80 rounded-2xl" />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Dashboard"
        title="Store overview"
        description="Live metrics calculated from the PostgreSQL database. Sample orders and reviews are included in development data."
        actions={
          <>
            <Link href="/admin/products/create" className="btn-primary h-9 px-4 text-xs">
              Add bicycle
            </Link>
            <Link href="/admin/orders" className="btn-outline h-9 px-4 text-xs">
              Manage orders
            </Link>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Revenue (paid)"
          value={formatINR(data.revenue)}
          hint={`${data.paidOrders} paid orders · ${formatINR(data.deliveredRevenue)} delivered`}
          icon={<IndianRupee className="h-4 w-4" />}
          tone="dark"
        />
        <StatCard
          label="Total orders"
          value={String(data.totalOrders)}
          hint={`${data.pendingOrders} awaiting action`}
          icon={<ShoppingBag className="h-4 w-4" />}
        />
        <StatCard
          label="Customers"
          value={String(data.totalCustomers)}
          hint="Registered customer accounts"
          icon={<Users className="h-4 w-4" />}
        />
        <StatCard
          label="Active bicycles"
          value={String(data.totalProducts)}
          hint={`${data.lowStockCount} low-stock variants`}
          icon={<Package className="h-4 w-4" />}
        />
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Link href="/admin/orders?status=PENDING" className="rounded-2xl border border-ink/10 bg-white p-4 transition hover:border-ink/30">
          <p className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.16em] text-ink-400">
            Pending orders <ArrowUpRight className="h-3.5 w-3.5" />
          </p>
          <p className="mt-2 font-display text-2xl font-semibold">{data.pendingOrders}</p>
        </Link>
        <Link href="/admin/reviews?status=pending" className="rounded-2xl border border-ink/10 bg-white p-4 transition hover:border-ink/30">
          <p className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.16em] text-ink-400">
            Reviews to moderate <ArrowUpRight className="h-3.5 w-3.5" />
          </p>
          <p className="mt-2 font-display text-2xl font-semibold">{data.pendingReviews}</p>
        </Link>
        <Link href="/admin/inventory?lowStock=true" className="rounded-2xl border border-ink/10 bg-white p-4 transition hover:border-ink/30">
          <p className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.16em] text-ink-400">
            Low stock <ArrowUpRight className="h-3.5 w-3.5" />
          </p>
          <p className="mt-2 font-display text-2xl font-semibold">{data.lowStockCount}</p>
        </Link>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <div className="rounded-2xl border border-ink/10 bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold">Revenue · last 30 days</h2>
              <p className="text-[11px] text-ink-400">Paid orders only, sample data included</p>
            </div>
            <AdminBadge tone="lime">Live</AdminBadge>
          </div>
          <Sparkline data={data.salesTrend} />
          <div className="mt-1 flex justify-between text-[10px] text-ink-400">
            <span>{formatDate(data.salesTrend[0]?.date)}</span>
            <span>{formatDate(data.salesTrend[data.salesTrend.length - 1]?.date)}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-ink/10 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Best-selling bicycles</h2>
            <Link href="/admin/analytics" className="text-[11px] font-semibold underline">
              Analytics
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {data.bestSellers.length ? (
              data.bestSellers.map((entry) => (
                <div key={entry.product.id} className="flex items-center gap-3">
                  <div className="relative h-12 w-14 shrink-0 overflow-hidden rounded-lg bg-paper">
                    {entry.product.images[0] ? (
                      <Image src={entry.product.images[0].url} alt="" fill sizes="56px" className="object-cover" />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold">{entry.product.name}</p>
                    <p className="text-[10px] text-ink-400">{entry.unitsSold} units sold</p>
                  </div>
                  <span className="text-xs font-semibold">{formatINR(entry.revenue)}</span>
                </div>
              ))
            ) : (
              <p className="text-xs text-ink-400">No sales recorded yet.</p>
            )}
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Recent orders</h2>
            <Link href="/admin/orders" className="flex items-center gap-1 text-[11px] font-semibold underline">
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <AdminTable>
            <thead>
              <tr>
                <th className={thClass}>Order</th>
                <th className={thClass}>Customer</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Total</th>
                <th className={thClass}>Date</th>
              </tr>
            </thead>
            <tbody>
              {data.recentOrders.map((order) => (
                <tr key={order.id} className="hover:bg-paper/50">
                  <td className={tdClass}>
                    <Link href={`/admin/orders/${order.id}`} className="font-semibold text-ink hover:underline">
                      {order.orderNumber}
                    </Link>
                  </td>
                  <td className={tdClass}>
                    <p className="font-medium text-ink-700">{order.customer?.name}</p>
                    <p className="text-[10px] text-ink-400">{order.customer?.email}</p>
                  </td>
                  <td className={tdClass}>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${orderStatusTone(order.status)}`}>
                      {order.status}
                    </span>
                  </td>
                  <td className={`${tdClass} font-semibold`}>{formatINR(order.total)}</td>
                  <td className={tdClass}>{formatDate(order.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </AdminTable>
        </div>

        <div className="rounded-2xl border border-ink/10 bg-white p-5">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <h2 className="font-display text-lg font-semibold">Low stock</h2>
          </div>
          <div className="mt-4 space-y-3">
            {data.lowStock.length ? (
              data.lowStock.map((item) => (
                <div key={item.variantId} className="flex items-center justify-between gap-2 border-b border-ink/5 pb-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold">{item.product.name}</p>
                    <p className="text-[10px] text-ink-400">
                      {item.size} · {item.color} · {item.sku}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      item.quantity <= 0 ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    {item.quantity}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-xs text-ink-400">All variants are above the low-stock threshold.</p>
            )}
          </div>
          <Link href="/admin/inventory" className="mt-4 flex items-center gap-1 text-[11px] font-semibold underline">
            <Boxes className="h-3.5 w-3.5" /> Manage inventory
          </Link>
        </div>
      </div>

      <p className="mt-6 flex items-center gap-1.5 text-[10px] text-ink-400">
        <Star className="h-3 w-3" /> Metrics refresh every minute. Revenue counts paid, non-cancelled orders.
      </p>
    </div>
  );
}
