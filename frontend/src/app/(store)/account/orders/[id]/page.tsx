"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  CreditCard,
  MapPin,
  Package,
  Truck,
  XCircle,
} from "lucide-react";
import type { Order, OrderStatus } from "@/types";
import { api, apiMessage } from "@/lib/api";
import { formatDate, formatINR, orderStatusTone } from "@/lib/utils";
import { payForOrder } from "@/lib/razorpay";
import { Skeleton } from "@/components/ui/States";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { GstTaxInvoiceButton } from "@/components/orders/GstTaxInvoice";

const progressSteps: { status: OrderStatus; label: string }[] = [
  { status: "CONFIRMED", label: "Confirmed" },
  { status: "PROCESSING", label: "Processing" },
  { status: "READY_FOR_PICKUP", label: "Ready for Pickup" },
  { status: "SHIPPED", label: "Shipped" },
  { status: "DELIVERED", label: "Delivered" },
];

function statusIndex(status: OrderStatus) {
  return progressSteps.findIndex((step) => step.status === status);
}

function OrderDetail() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [paying, setPaying] = useState(false);

  const { data: order, isLoading } = useQuery<Order>({
    queryKey: ["order", params.id],
    queryFn: () => api<Order>(`/orders/${params.id}`),
  });

  const cancel = useMutation({
    mutationFn: () =>
      api<Order>(`/orders/${params.id}/cancel`, {
        method: "POST",
        body: JSON.stringify({ reason }),
      }),
    onSuccess: () => {
      toast.success("Order cancelled");
      setCancelOpen(false);
      queryClient.invalidateQueries({ queryKey: ["order", params.id] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
    onError: (error) => toast.error(apiMessage(error)),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-48 rounded-3xl" />
        <Skeleton className="h-64 rounded-3xl" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="rounded-3xl border border-ink/10 bg-white p-10 text-center">
        <h1 className="font-display text-2xl font-semibold">Order not found</h1>
        <Link href="/account/orders" className="btn-primary mt-5">
          Back to orders
        </Link>
      </div>
    );
  }

  const placed = searchParams.get("placed") === "1";
  const paymentPending = searchParams.get("payment") === "pending";
  const canCancel = ["PENDING", "CONFIRMED", "PROCESSING"].includes(order.status);
  const cancellable = canCancel && order.status !== "CANCELLED";
  const index = statusIndex(order.status);
  const isCancelled = ["CANCELLED", "REFUNDED"].includes(order.status);
  const canPay =
    order.paymentMethod === "RAZORPAY" &&
    order.paymentStatus === "PENDING" &&
    !isCancelled;

  const handlePay = async () => {
    setPaying(true);
    try {
      await payForOrder(order, {
        onSuccess: () => {
          toast.success("Payment verified — order confirmed");
          queryClient.invalidateQueries({ queryKey: ["order", params.id] });
          queryClient.invalidateQueries({ queryKey: ["orders"] });
        },
        onDismiss: () => toast.message("Payment not completed. Your order is still pending."),
      });
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="space-y-5">
      <Link href="/account/orders" className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-500 hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" /> All orders
      </Link>

      {placed ? (
        <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="text-sm font-semibold">
              {order.paymentMethod === "COD" ? "Order placed successfully" : "Order confirmed"}
            </p>
            <p className="text-xs">
              A confirmation has been sent to your email. We will update you when it ships.
            </p>
          </div>
        </div>
      ) : null}

      {paymentPending && order.paymentStatus === "PENDING" ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
          <div>
            <p className="text-sm font-semibold">Payment not completed</p>
            <p className="text-xs">Your order is saved as pending. Complete payment to confirm it.</p>
          </div>
          {canPay ? (
            <Button size="sm" onClick={handlePay} loading={paying}>
              <CreditCard className="h-4 w-4" /> Pay now
            </Button>
          ) : null}
        </div>
      ) : null}

      <div className="rounded-3xl border border-ink/10 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-400">Order</p>
            <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight">{order.orderNumber}</h1>
            <p className="mt-1 text-xs text-ink-400">Placed {formatDate(order.createdAt, true)}</p>
          </div>
          <div className="flex flex-col items-end gap-2 text-right">
            <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wide ${orderStatusTone(order.status)}`}>
              {order.status}
            </span>
            <p className="font-display text-xl font-semibold">{formatINR(order.total)}</p>
            <GstTaxInvoiceButton order={order} />
          </div>
        </div>

        {!isCancelled ? (
          <div className="mt-6">
            <div className="flex items-center justify-between">
              {progressSteps.map((step, stepIdx) => {
                const active = index >= stepIdx && index >= 0;
                return (
                  <div key={step.status} className="flex flex-1 flex-col items-center gap-1.5">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full ${
                        active ? "bg-ink text-paper" : "bg-ink/[0.06] text-ink-300"
                      }`}
                    >
                      {active ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Circle className="h-3 w-3" />}
                    </span>
                    <span className={`text-center text-[10px] ${active ? "font-semibold text-ink" : "text-ink-400"}`}>
                      {step.label}
                    </span>
                  </div>
                );
              })}
            </div>
            {order.trackingNumber ? (
              <p className="mt-3 flex items-center justify-center gap-1.5 rounded-xl bg-paper py-2 text-xs text-ink-600">
                <Truck className="h-3.5 w-3.5" />
                {order.carrier ? `${order.carrier} · ` : ""}Tracking {order.trackingNumber}
              </p>
            ) : null}
          </div>
        ) : (
          <p className="mt-4 flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">
            <XCircle className="h-4 w-4" />
            {order.status === "REFUNDED" ? "This order was refunded." : "This order was cancelled."}{" "}
            {order.cancellationReason ? `Reason: ${order.cancellationReason}` : ""}
          </p>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          <div className="rounded-3xl border border-ink/10 bg-white p-5">
            <h2 className="font-display text-lg font-semibold">Items</h2>
            <ul className="mt-3 divide-y divide-ink/10">
              {order.items.map((item) => (
                <li key={item.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-paper">
                    {item.image ? (
                      <Image src={item.image} alt={item.name} fill sizes="80px" className="object-cover" />
                    ) : (
                      <Package className="absolute inset-0 m-auto h-5 w-5 text-ink-300" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    {item.slug ? (
                      <Link href={`/products/${item.slug}`} className="text-sm font-semibold hover:underline">
                        {item.name}
                      </Link>
                    ) : (
                      <p className="text-sm font-semibold">{item.name}</p>
                    )}
                    <p className="text-[11px] text-ink-400">
                      {item.variant} · SKU {item.sku}
                    </p>
                    <p className="mt-1 text-xs text-ink-500">
                      Qty {item.quantity} × {formatINR(item.unitPrice)}
                    </p>
                  </div>
                  <span className="text-sm font-semibold">{formatINR(item.totalPrice)}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl border border-ink/10 bg-white p-5">
            <h2 className="font-display text-lg font-semibold">Status history</h2>
            <ol className="mt-3 space-y-3">
              {order.events.map((event) => (
                <li key={event.id} className="flex gap-3">
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-lime-500" />
                  <div>
                    <p className="text-xs font-semibold">
                      {event.status} · <span className="font-normal text-ink-400">{formatDate(event.createdAt, true)}</span>
                    </p>
                    <p className="text-xs text-ink-500">{event.message}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="space-y-5">
          <div className="rounded-3xl border border-ink/10 bg-white p-5">
            <h2 className="font-display text-base font-semibold">Delivery</h2>
            <div className="mt-3 flex gap-2 text-xs text-ink-500">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
              <div>
                <p className="font-semibold text-ink-700">{order.shippingAddress.fullName}</p>
                <p>{order.shippingAddress.phone}</p>
                <p className="mt-1 leading-relaxed">
                  {order.shippingAddress.addressLine1}
                  {order.shippingAddress.addressLine2 ? `, ${order.shippingAddress.addressLine2}` : ""}
                  <br />
                  {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
                  {order.shippingAddress.postalCode}
                  <br />
                  {order.shippingAddress.country}
                </p>
              </div>
            </div>
            <p className="mt-3 border-t border-ink/10 pt-3 text-xs text-ink-500">
              {order.deliveryMethod === "express" ? "Express delivery" : "Standard delivery"}
              {order.estimatedDeliveryAt
                ? ` · estimated ${formatDate(order.estimatedDeliveryAt)}`
                : ""}
            </p>
          </div>

          <div className="rounded-3xl border border-ink/10 bg-white p-5">
            <h2 className="font-display text-base font-semibold">Payment</h2>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-ink-500">Method</dt>
                <dd className="font-medium">{order.paymentMethod === "COD" ? "Cash on Delivery" : "Razorpay"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-500">Status</dt>
                <dd className="font-semibold">{order.paymentStatus}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-500">Subtotal</dt>
                <dd>{formatINR(order.subtotal)}</dd>
              </div>
              {order.discount > 0 ? (
                <div className="flex justify-between text-emerald-700">
                  <dt>Discount {order.couponCode ? `(${order.couponCode})` : ""}</dt>
                  <dd>−{formatINR(order.discount)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between">
                <dt className="text-ink-500">Shipping</dt>
                <dd>{order.shippingCharge === 0 ? "Free" : formatINR(order.shippingCharge)}</dd>
              </div>
              <div className="flex justify-between border-t border-ink/10 pt-2 text-sm">
                <dt className="font-semibold">Total</dt>
                <dd className="font-display text-base font-semibold">{formatINR(order.total)}</dd>
              </div>
            </dl>
            {canPay ? (
              <Button size="sm" className="mt-3 w-full" onClick={handlePay} loading={paying}>
                <CreditCard className="h-4 w-4" /> Complete payment
              </Button>
            ) : null}
          </div>

          {cancellable ? (
            <div className="rounded-3xl border border-ink/10 bg-white p-5">
              <h2 className="font-display text-base font-semibold">Need to cancel?</h2>
              <p className="mt-1 text-xs text-ink-500">
                Orders can be cancelled before dispatch. Paid orders are refunded to the original
                payment method.
              </p>
              <Button variant="outline" size="sm" className="mt-3 w-full" onClick={() => setCancelOpen(true)}>
                Cancel order
              </Button>
            </div>
          ) : null}
        </div>
      </div>

      <Modal open={cancelOpen} onClose={() => setCancelOpen(false)} title="Cancel this order?">
        <p className="text-sm text-ink-500">
          This cannot be undone. If you have already paid, the refund will be processed to your
          original payment method.
        </p>
        <div className="mt-4">
          <label className="mb-1.5 block text-[13px] font-semibold text-ink-700">
            Reason (optional)
          </label>
          <Textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Tell us why you are cancelling"
            rows={3}
          />
        </div>
        <div className="mt-4 flex gap-2">
          <Button variant="danger" onClick={() => cancel.mutate()} loading={cancel.isPending}>
            Yes, cancel order
          </Button>
          <Button variant="ghost" onClick={() => setCancelOpen(false)}>
            Keep order
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export default function OrderDetailPage() {
  return (
    <Suspense fallback={<div className="py-10">Loading order…</div>}>
      <OrderDetail />
    </Suspense>
  );
}
