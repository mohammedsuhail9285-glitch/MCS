"use client";

import { useState } from "react";
import { FileText, Printer } from "lucide-react";
import type { Order } from "@/types";
import { STORE_CONFIG } from "@/config/store";
import { formatDate, formatINR } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

export function GstTaxInvoiceButton({ order }: { order: Order }) {
  const [open, setOpen] = useState(false);

  const cgst = order.cgstAmount ?? 0;
  const sgst = order.sgstAmount ?? 0;
  const igst = order.igstAmount ?? 0;
  const isIntraState = igst === 0;
  const totalTaxable = order.items.reduce(
    (sum, item) => sum + (item.taxableValue ?? item.totalPrice),
    0,
  );

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <FileText className="h-4 w-4" />
        GST Tax Invoice
      </Button>

      <Modal open={open} onClose={() => setOpen(false)} title="GST Tax Invoice" className="max-w-3xl">
        <div className="space-y-5 text-xs text-ink">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-4 print:hidden">
            <p className="text-xs text-ink-500">
              Tax Invoice generated for Order <strong>{order.orderNumber}</strong>
            </p>
            <Button size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Print / Save PDF
            </Button>
          </div>

          <div className="rounded-xl border border-black/15 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-black/10 pb-4">
              <div>
                <p className="text-base font-black uppercase tracking-tight">
                  {STORE_CONFIG.storeName}
                </p>
                <p className="mt-1 max-w-sm text-ink-600">
                  {STORE_CONFIG.addressLine}, {STORE_CONFIG.city}, {STORE_CONFIG.state}{" "}
                  {STORE_CONFIG.pincode}, {STORE_CONFIG.country}
                </p>
                <p className="mt-1 font-medium text-ink-700">
                  Phone: {STORE_CONFIG.phone} · State Code: {STORE_CONFIG.stateCode}
                </p>
                <p className="mt-0.5 font-semibold">GSTIN: {STORE_CONFIG.gstin}</p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-sm font-black uppercase tracking-wider text-ruby">
                  Tax Invoice
                </p>
                <p className="mt-1">
                  Invoice No:{" "}
                  <strong>{order.invoiceNumber || `MCS-INV-${order.orderNumber}`}</strong>
                </p>
                <p>
                  Invoice Date:{" "}
                  <strong>{formatDate(order.invoiceDate || order.createdAt)}</strong>
                </p>
                <p>
                  Order No: <strong>{order.orderNumber}</strong>
                </p>
                <p>
                  Payment: <strong>{order.paymentMethod}</strong> ({order.paymentStatus})
                </p>
              </div>
            </div>

            <div className="mt-4 grid gap-4 border-b border-black/10 pb-4 sm:grid-cols-2">
              <div>
                <p className="font-bold uppercase tracking-wider text-ink-500">
                  Billed / Shipped To
                </p>
                <p className="mt-1 font-semibold">{order.shippingAddress.fullName}</p>
                <p className="text-ink-600">
                  {order.shippingAddress.addressLine1}
                  {order.shippingAddress.addressLine2
                    ? `, ${order.shippingAddress.addressLine2}`
                    : ""}
                </p>
                <p className="text-ink-600">
                  {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
                  {order.shippingAddress.postalCode}
                </p>
                <p className="text-ink-600">Phone: {order.shippingAddress.phone}</p>
              </div>
              {order.isB2B && (order.buyerCompanyName || order.buyerGstin) && (
                <div>
                  <p className="font-bold uppercase tracking-wider text-ink-500">
                    B2B GST Details
                  </p>
                  <p className="mt-1 font-semibold">{order.buyerCompanyName}</p>
                  <p className="mt-0.5 font-mono font-semibold">
                    Buyer GSTIN: {order.buyerGstin}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-black/15 text-[11px] font-bold uppercase tracking-wider text-ink-600">
                    <th className="py-2 pr-2">Item</th>
                    <th className="py-2 px-2">HSN/SAC</th>
                    <th className="py-2 px-2 text-right">Qty</th>
                    <th className="py-2 px-2 text-right">Unit MRP</th>
                    <th className="py-2 px-2 text-right">Taxable</th>
                    <th className="py-2 px-2 text-right">GST %</th>
                    <th className="py-2 pl-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10">
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2 pr-2">
                        <p className="font-semibold">{item.name}</p>
                        <p className="text-[11px] text-ink-500">
                          {item.variant} · SKU: {item.sku}
                        </p>
                      </td>
                      <td className="py-2 px-2 font-mono">{item.hsnCode || "87120010"}</td>
                      <td className="py-2 px-2 text-right">{item.quantity}</td>
                      <td className="py-2 px-2 text-right">{formatINR(item.unitPrice)}</td>
                      <td className="py-2 px-2 text-right">
                        {formatINR(item.taxableValue ?? item.totalPrice)}
                      </td>
                      <td className="py-2 px-2 text-right">{item.gstRate ?? 5}%</td>
                      <td className="py-2 pl-2 text-right font-semibold">
                        {formatINR(item.totalPrice)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex flex-col items-end border-t border-black/10 pt-4">
              <dl className="w-full max-w-xs space-y-1.5">
                <div className="flex justify-between text-ink-600">
                  <dt>Taxable Value</dt>
                  <dd>{formatINR(totalTaxable)}</dd>
                </div>
                {isIntraState ? (
                  <>
                    <div className="flex justify-between text-ink-600">
                      <dt>CGST (Tamil Nadu)</dt>
                      <dd>{formatINR(cgst)}</dd>
                    </div>
                    <div className="flex justify-between text-ink-600">
                      <dt>SGST (Tamil Nadu)</dt>
                      <dd>{formatINR(sgst)}</dd>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between text-ink-600">
                    <dt>IGST (Inter-State)</dt>
                    <dd>{formatINR(igst)}</dd>
                  </div>
                )}
                {order.discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <dt>Discount ({order.couponCode || "Promo"})</dt>
                    <dd>−{formatINR(order.discount)}</dd>
                  </div>
                )}
                <div className="flex justify-between text-ink-600">
                  <dt>Shipping / Handling</dt>
                  <dd>{order.shippingCharge === 0 ? "Free" : formatINR(order.shippingCharge)}</dd>
                </div>
                <div className="flex justify-between border-t border-black/15 pt-2 text-sm font-black">
                  <dt>Grand Total (Incl. GST)</dt>
                  <dd>{formatINR(order.total)}</dd>
                </div>
                {order.isBookingAdvance && (
                  <>
                    <div className="flex justify-between text-ink-600">
                      <dt>Booking Advance</dt>
                      <dd>{formatINR(order.advancePaid ?? 0)}</dd>
                    </div>
                    <div className="flex justify-between font-semibold text-amber-700">
                      <dt>Balance Due at Delivery/Pickup</dt>
                      <dd>{formatINR(order.balanceDue ?? 0)}</dd>
                    </div>
                  </>
                )}
              </dl>
            </div>

            <p className="mt-5 border-t border-black/10 pt-3 text-[11px] text-ink-500">
              All product prices are MRP inclusive of GST. Computer-generated tax invoice by{" "}
              {STORE_CONFIG.storeName}, {STORE_CONFIG.city}.
            </p>
          </div>
        </div>
      </Modal>
    </>
  );
}
