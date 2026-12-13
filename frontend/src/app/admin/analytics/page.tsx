"use client";

import { useQuery } from "@tanstack/react-query";
import { BarChart3, TrendingUp, Users } from "lucide-react";
import { api } from "@/lib/api";
import type { AnalyticsData } from "@/types";
import { formatINR, orderStatusTone } from "@/lib/utils";
import { PageHeader, StatCard, AdminTable, thClass, tdClass } from "@/components/admin/ui";
import { Skeleton } from "@/components/ui/States";

function monthLabel(month: string) {
  const [year, value] = month.split("-");
  return new Date(Number(year), Number(value) - 1, 1).toLocaleDateString("en-IN", { month: "short" });
}

export default function AnalyticsPage() {
  const { data, isLoading } = useQuery<AnalyticsData>({
    queryKey: ["admin-analytics"],
    queryFn: () => api<AnalyticsData>("/admin/analytics"),
  });

  if (isLoading || !data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    );
  }

  const totalRevenue = data.monthlySales.reduce((sum, point) => sum + point.revenue, 0);
  const totalOrders = data.monthlySales.reduce((sum, point) => sum + point.orders, 0);
  const totalUnits = data.categoryBreakdown.reduce((sum, entry) => sum + entry.units, 0);
  const maxRevenue = Math.max(...data.monthlySales.map((point) => point.revenue), 1);
  const maxCategory = Math.max(...data.categoryBreakdown.map((entry) => entry.revenue), 1);
  const maxCustomers = Math.max(...data.customerGrowth.map((entry) => entry.customers), 1);

  return (
    <div>
      <PageHeader
        eyebrow="Insights"
        title="Analytics"
        description="Sales, category and customer trends from the last 12 months. All values are calculated from database records."
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Revenue · 12 months"
          value={formatINR(totalRevenue)}
          hint="Paid orders, excludes cancelled/refunded"
          icon={<TrendingUp className="h-4 w-4" />}
          tone="dark"
        />
        <StatCard label="Orders" value={String(totalOrders)} hint="All orders placed" icon={<BarChart3 className="h-4 w-4" />} />
        <StatCard label="Units sold" value={String(totalUnits)} hint="Across all categories" />
        <StatCard
          label="Categories"
          value={String(data.categoryBreakdown.length)}
          hint="With recorded sales"
          icon={<Users className="h-4 w-4" />}
        />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <div className="rounded-2xl border border-ink/10 bg-white p-5">
          <div className="flex items-baseline justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold">Monthly revenue</h2>
              <p className="text-[11px] text-ink-400">Paid revenue by month</p>
            </div>
            <p className="text-[11px] text-ink-400">12 months</p>
          </div>
          <div className="mt-6 flex h-52 items-end gap-1.5">
            {data.monthlySales.map((point) => (
              <div key={point.month} className="group flex flex-1 flex-col items-center gap-1.5">
                <div className="relative flex w-full flex-1 items-end">
                  <div
                    className="w-full rounded-t-md bg-ink transition group-hover:bg-lime-500"
                    style={{ height: `${Math.max(2, (point.revenue / maxRevenue) * 100)}%` }}
                    title={`${monthLabel(point.month)}: ${formatINR(point.revenue)} · ${point.orders} orders`}
                  />
                </div>
                <span className="text-[9px] text-ink-400">{monthLabel(point.month)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-ink/10 bg-white p-5">
          <h2 className="font-display text-lg font-semibold">Revenue by category</h2>
          <div className="mt-4 space-y-3">
            {data.categoryBreakdown.map((entry) => (
              <div key={entry.category}>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-ink-700">{entry.category}</span>
                  <span className="text-ink-400">{formatINR(entry.revenue)}</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-ink/[0.06]">
                  <div
                    className="h-full rounded-full bg-lime-500"
                    style={{ width: `${(entry.revenue / maxCategory) * 100}%` }}
                  />
                </div>
                <p className="mt-0.5 text-[9px] text-ink-400">{entry.units} units</p>
              </div>
            ))}
            {!data.categoryBreakdown.length ? <p className="text-xs text-ink-400">No sales data yet.</p> : null}
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <div className="rounded-2xl border border-ink/10 bg-white p-5">
          <h2 className="font-display text-lg font-semibold">Top products by units</h2>
          <div className="mt-3">
            <AdminTable className="border-0">
              <thead>
                <tr>
                  <th className={thClass}>Product</th>
                  <th className={thClass}>Units</th>
                  <th className={thClass}>Revenue</th>
                </tr>
              </thead>
              <tbody>
                {data.topProducts.map((entry, index) => (
                  <tr key={entry.productId}>
                    <td className={tdClass}>
                      <span className="mr-2 text-[10px] text-ink-300">{String(index + 1).padStart(2, "0")}</span>
                      {entry.name}
                    </td>
                    <td className={tdClass}>{entry.units}</td>
                    <td className={`${tdClass} font-semibold`}>{formatINR(entry.revenue)}</td>
                  </tr>
                ))}
                {!data.topProducts.length ? (
                  <tr>
                    <td colSpan={3} className="px-4 py-8 text-center text-ink-400">
                      No product sales yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </AdminTable>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-ink/10 bg-white p-5">
            <h2 className="font-display text-lg font-semibold">Order status mix</h2>
            <div className="mt-3 space-y-2">
              {data.statusBreakdown.map((entry) => (
                <div key={entry.status} className="flex items-center justify-between text-xs">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${orderStatusTone(entry.status)}`}>
                    {entry.status}
                  </span>
                  <span className="font-semibold">{entry.count}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-ink/10 bg-white p-5">
            <h2 className="font-display text-lg font-semibold">New customers</h2>
            <div className="mt-4 flex h-24 items-end gap-1.5">
              {data.customerGrowth.map((entry) => (
                <div key={entry.month} className="flex flex-1 flex-col items-center gap-1">
                  <div className="flex w-full flex-1 items-end">
                    <div
                      className="w-full rounded-t bg-amber-400"
                      style={{ height: `${Math.max(3, (entry.customers / maxCustomers) * 100)}%` }}
                      title={`${monthLabel(entry.month)}: ${entry.customers} customers`}
                    />
                  </div>
                  <span className="text-[8px] text-ink-400">{monthLabel(entry.month)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
