"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, CreditCard, MapPin, Package, Truck } from "lucide-react";
import { api, apiMessage } from "@/lib/api";
import type { Order, OrderStatus } from "@/types";
import { formatDate, formatINR, orderStatusTone } from "@/lib/utils";
import { PageHeader, AdminBadge } from "@/components/admin/ui";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/States";
import { GstTaxInvoiceButton } from "@/components/orders/GstTaxInvoice";

const transitions: Record<string, OrderStatus[]> = {
  PENDING: ["CONFIRMED", "READY_FOR_PICKUP", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "READY_FOR_PICKUP", "CANCELLED"],
  PROCESSING: ["SHIPPED", "READY_FOR_PICKUP", "CANCELLED"],
  READY_FOR_PICKUP: ["DELIVERED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: ["REFUNDED"],
  CANCELLED: [],
  REFUNDED: [],
};

export default function AdminOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [nextStatus, setNextStatus] = useState<OrderStatus | "">("");
  const [statusMessage, setStatusMessage] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [carrier, setCarrier] = useState("");
  const [estimated, setEstimated] = useState("");

  const { data: order, isLoading } = useQuery<Order>({
    queryKey: ["admin-order", params.id],
    queryFn: () => api<Order>(`/admin/orders/${params.id}`),
  });

  useEffect(() => {
    if (order) {
      setTrackingNumber(order.trackingNumber ?? "");
      setCarrier(order.carrier ?? "");
      setEstimated(order.estimatedDeliveryAt ? order.estimatedDeliveryAt.slice(0, 10) : "");
      setNextStatus(transitions[order.status]?.[0] ?? "");
    }
  }, [order]);

  const updateStatus = useMutation({
    mutationFn: () =>
      api<Order>(`/admin/orders/${params.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus, message: statusMessage || undefined }),
      }),
    onSuccess: () => {
      toast.success("Order status updated");
      queryClient.invalidateQueries({ queryKey: ["admin-order", params.id] });
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      setStatusMessage("");
      setNextStatus("");
    },
    onError: (error) => toast.error(apiMessage(error)),
  });

  const updateTracking = useMutation({
    mutationFn: () =>
      api<Order>(`/admin/orders/${params.id}/tracking`, {
        method: "PATCH",
        body: JSON.stringify({
          trackingNumber,
          carrier,
          estimatedDeliveryAt: estimated ? new Date(estimated).toISOString() : null,
        }),
      }),
    onSuccess: () => {
      toast.success("Tracking updated");
      queryClient.invalidateQueries({ queryKey: ["admin-order", params.id] });
    },
    onError: (error) => toast.error(apiMessage(error)),
  });

  const refund = useMutation({
    mutationFn: () => api<Order>(`/admin/orders/${params.id}/refund`, { method: "POST" }),
    onSuccess: () => {
      toast.success("Refund processed and recorded");
      queryClient.invalidateQueries({ queryKey: ["admin-order", params.id] });
    },
    onError: (error) => toast.error(apiMessage(error)),
  });

  if (isLoading || !order) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-40 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    );
  }

  const paidPayment = order.payments.find((payment) => payment.status === "PAID");
  const canRefund = Boolean(paidPayment?.provider === "RAZORPAY" && order.paymentStatus !== "REFUNDED");
  const options = transitions[order.status] ?? [];

  return (
    <div>
      <Link href="/admin/orders" className="mb-3 inline-flex items-center gap-1 text-xs font-medium text-ink-500 hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" /> Orders
      </Link>
      <PageHeader
        eyebrow="Order"
        title={order.orderNumber}
        description={`Placed ${formatDate(order.createdAt, true)} · ${order.items.length} line items`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <GstTaxInvoiceButton order={order} />
            <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wide ${orderStatusTone(order.status)}`}>
              {order.status}
            </span>
          </div>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <div className="space-y-4">
          <section className="rounded-2xl border border-ink/10 bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Items</h2>
              <span className="text-sm font-semibold">{formatINR(order.total)}</span>
            </div>
            <ul className="mt-3 divide-y divide-ink/10">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="relative h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-paper">
                    {item.image ? (
                      <Image src={item.image} alt="" fill sizes="64px" className="object-cover" />
                    ) : (
                      <Package className="absolute inset-0 m-auto h-5 w-5 text-ink-300" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-ink">{item.name}</p>
                    <p className="text-[10px] text-ink-400">
                      {item.variant} · SKU {item.sku}
                    </p>
                    <p className="text-[10px] text-ink-400">
                      Qty {item.quantity} × {formatINR(item.unitPrice)}
                    </p>
                  </div>
                  <span className="text-xs font-semibold">{formatINR(item.totalPrice)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1.5 border-t border-ink/10 pt-3 text-xs">
              <div className="flex justify-between">
                <dt className="text-ink-400">Subtotal</dt>
                <dd>{formatINR(order.subtotal)}</dd>
              </div>
              {order.discount > 0 ? (
                <div className="flex justify-between text-emerald-700">
                  <dt>Discount {order.couponCode ? `(${order.couponCode})` : ""}</dt>
                  <dd>−{formatINR(order.discount)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between">
                <dt className="text-ink-400">Shipping</dt>
                <dd>{order.shippingCharge === 0 ? "Free" : formatINR(order.shippingCharge)}</dd>
              </div>
              <div className="flex justify-between border-t border-ink/10 pt-1.5 text-sm font-semibold">
                <dt>Total</dt>
                <dd>{formatINR(order.total)}</dd>
              </div>
            </dl>
            {order.customerNote ? (
              <p className="mt-3 rounded-xl bg-paper p-3 text-[11px] text-ink-600">
                <strong>Customer note:</strong> {order.customerNote}
              </p>
            ) : null}
          </section>

          <section className="rounded-2xl border border-ink/10 bg-white p-5">
            <h2 className="font-display text-lg font-semibold">Status history</h2>
            <ol className="mt-3 space-y-3">
              {order.events.map((event) => (
                <li key={event.id} className="flex gap-3">
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-lime-500" />
                  <div>
                    <p className="text-[11px] font-semibold">
                      {event.status} · <span className="font-normal text-ink-400">{formatDate(event.createdAt, true)}</span>
                    </p>
                    <p className="text-[11px] text-ink-500">{event.message}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="space-y-4">
          <section className="rounded-2xl border border-ink/10 bg-white p-5">
            <h2 className="font-display text-lg font-semibold">Update status</h2>
            {options.length ? (
              <div className="mt-3 space-y-3">
                <Select
                  label="Next status"
                  value={nextStatus}
                  onChange={(event) => setNextStatus(event.target.value as OrderStatus)}
                >
                  {options.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </Select>
                <Input
                  label="Message (added to history)"
                  value={statusMessage}
                  onChange={(event) => setStatusMessage(event.target.value)}
                  placeholder="Optional note for the customer timeline"
                />
                <Button
                  size="sm"
                  onClick={() => updateStatus.mutate()}
                  loading={updateStatus.isPending}
                  disabled={!nextStatus}
                >
                  Update status
                </Button>
              </div>
            ) : (
              <p className="mt-2 text-xs text-ink-400">This order is in a final state and cannot transition further.</p>
            )}
            {order.status === "DELIVERED" && canRefund ? (
              <Button
                size="sm"
                variant="danger"
                className="mt-3"
                loading={refund.isPending}
                onClick={() => {
                  if (confirm("Refund the full captured amount via Razorpay?")) refund.mutate();
                }}
              >
                <CreditCard className="h-3.5 w-3.5" /> Refund via Razorpay
              </Button>
            ) : null}
          </section>

          <section className="rounded-2xl border border-ink/10 bg-white p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <Truck className="h-4 w-4" /> Shipment
            </h2>
            <div className="mt-3 space-y-3">
              <Input label="Carrier" value={carrier} onChange={(event) => setCarrier(event.target.value)} />
              <Input
                label="Tracking number"
                value={trackingNumber}
                onChange={(event) => setTrackingNumber(event.target.value)}
              />
              <Input
                label="Estimated delivery"
                type="date"
                value={estimated}
                onChange={(event) => setEstimated(event.target.value)}
              />
              <Button size="sm" variant="outline" onClick={() => updateTracking.mutate()} loading={updateTracking.isPending}>
                Save shipment
              </Button>
            </div>
          </section>

          <section className="rounded-2xl border border-ink/10 bg-white p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <MapPin className="h-4 w-4" /> Delivery
            </h2>
            <div className="mt-2 text-xs leading-relaxed text-ink-600">
              <p className="font-semibold text-ink">{order.shippingAddress.fullName}</p>
              <p>{order.shippingAddress.phone}</p>
              <p className="mt-1">
                {order.shippingAddress.addressLine1}
                {order.shippingAddress.addressLine2 ? `, ${order.shippingAddress.addressLine2}` : ""}
                <br />
                {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.postalCode}
                <br />
                {order.shippingAddress.country}
              </p>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-ink/10 pt-3 text-[11px]">
              <span className="text-ink-400">Method</span>
              <span className="font-semibold capitalize">{order.deliveryMethod}</span>
            </div>
          </section>

          <section className="rounded-2xl border border-ink/10 bg-white p-5">
            <h2 className="font-display text-lg font-semibold">Payment</h2>
            <dl className="mt-2 space-y-1.5 text-[11px]">
              <div className="flex justify-between">
                <dt className="text-ink-400">Provider</dt>
                <dd className="font-medium">{order.paymentMethod}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-400">Status</dt>
                <dd>
                  <AdminBadge tone={order.paymentStatus === "PAID" ? "success" : "warning"}>
                    {order.paymentStatus}
                  </AdminBadge>
                </dd>
              </div>
              {order.payments[0]?.providerPaymentId ? (
                <div className="flex justify-between">
                  <dt className="text-ink-400">Payment ID</dt>
                  <dd className="truncate pl-2 font-mono text-[10px]">{order.payments[0].providerPaymentId}</dd>
                </div>
              ) : null}
            </dl>
          </section>

          {order.customer ? (
            <section className="rounded-2xl border border-ink/10 bg-white p-5">
              <h2 className="font-display text-lg font-semibold">Customer</h2>
              <p className="mt-2 text-xs font-semibold">{order.customer.name}</p>
              <p className="text-[11px] text-ink-400">{order.customer.email}</p>
              <p className="text-[11px] text-ink-400">{order.customer.phone}</p>
              <Link href="/admin/customers" className="mt-2 inline-block text-[11px] font-semibold underline">
                View customer
              </Link>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
