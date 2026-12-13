"use client";

import Link from "next/link";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Package } from "lucide-react";
import type { Order } from "@/types";
import { api } from "@/lib/api";
import { formatDate, formatINR, orderStatusTone } from "@/lib/utils";
import { EmptyState, Skeleton } from "@/components/ui/States";

export default function OrdersPage() {
  const { data: orders, isLoading } = useQuery<Order[]>({
    queryKey: ["orders"],
    queryFn: () => api<Order[]>("/orders?limit=30"),
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Purchase history</p>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">Your orders</h1>
        <p className="mt-1 text-sm text-ink-400">Track deliveries, view invoices and manage returns.</p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} className="h-36 rounded-2xl" />
          ))}
        </div>
      ) : orders && orders.length > 0 ? (
        <div className="space-y-3">
          {orders.map((order) => (
            <article key={order.id} className="rounded-2xl border border-ink/10 bg-white p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 pb-3">
                <div>
                  <p className="text-sm font-semibold">{order.orderNumber}</p>
                  <p className="text-[11px] text-ink-400">
                    Placed {formatDate(order.createdAt)} · {order.items.length} item
                    {order.items.length === 1 ? "" : "s"}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${orderStatusTone(order.status)}`}>
                    {order.status}
                  </span>
                  <span className="font-semibold">{formatINR(order.total)}</span>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {order.items.slice(0, 3).map((item) => (
                    <div key={item.id} className="relative h-14 w-16 overflow-hidden rounded-lg bg-paper">
                      {item.image ? (
                        <Image src={item.image} alt={item.name} fill sizes="64px" className="object-cover" />
                      ) : (
                        <Package className="absolute inset-0 m-auto h-5 w-5 text-ink-300" />
                      )}
                    </div>
                  ))}
                  <div className="ml-1 text-xs text-ink-500">
                    <p className="line-clamp-1 font-medium text-ink-700">{order.items[0]?.name}</p>
                    {order.items.length > 1 ? <p>+{order.items.length - 1} more</p> : null}
                    <p className="mt-0.5">
                      Payment:{" "}
                      <span
                        className={
                          order.paymentStatus === "PAID"
                            ? "font-semibold text-emerald-700"
                            : order.paymentStatus === "FAILED"
                              ? "font-semibold text-rose-600"
                              : "font-semibold text-amber-700"
                        }
                      >
                        {order.paymentStatus}
                      </span>
                    </p>
                  </div>
                </div>
                <Link
                  href={`/account/orders/${order.id}`}
                  className="flex items-center gap-1.5 rounded-full border border-ink/15 px-4 py-2 text-xs font-semibold transition hover:border-ink"
                >
                  View order <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Package className="h-8 w-8" />}
          title="No orders yet"
          description="When you place an order it will appear here with tracking and status updates."
          action={
            <Link href="/products" className="btn-primary">
              Browse bicycles
            </Link>
          }
        />
      )}
    </div>
  );
}
