"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { api, apiMessage } from "@/lib/api";
import type { Coupon } from "@/types";
import { formatDate, formatINR } from "@/lib/utils";
import { PageHeader, AdminTable, thClass, tdClass, AdminBadge } from "@/components/admin/ui";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/States";

interface CouponForm {
  code: string;
  description: string;
  discountType: "PERCENTAGE" | "FIXED";
  discountValue: string;
  minimumOrderValue: string;
  maximumDiscount: string;
  usageLimit: string;
  perUserLimit: string;
  startsAt: string;
  expiresAt: string;
  isActive: boolean;
}

const empty: CouponForm = {
  code: "",
  description: "",
  discountType: "PERCENTAGE",
  discountValue: "10",
  minimumOrderValue: "0",
  maximumDiscount: "",
  usageLimit: "",
  perUserLimit: "1",
  startsAt: "",
  expiresAt: "",
  isActive: true,
};

export default function AdminCouponsPage() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [form, setForm] = useState<CouponForm>(empty);

  const { data: coupons, isLoading } = useQuery<Coupon[]>({
    queryKey: ["admin-coupons"],
    queryFn: () => api<Coupon[]>("/admin/coupons"),
  });

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        code: form.code.trim().toUpperCase(),
        description: form.description.trim() || undefined,
        discountType: form.discountType,
        discountValue: Number(form.discountValue),
        minimumOrderValue: Number(form.minimumOrderValue) || 0,
        maximumDiscount: form.maximumDiscount ? Number(form.maximumDiscount) : null,
        usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
        perUserLimit: form.perUserLimit ? Number(form.perUserLimit) : null,
        startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
        expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
        isActive: form.isActive,
      };
      return editing
        ? api(`/admin/coupons/${editing.id}`, { method: "PATCH", body: JSON.stringify(payload) })
        : api("/admin/coupons", { method: "POST", body: JSON.stringify(payload) });
    },
    onSuccess: () => {
      toast.success(editing ? "Coupon updated" : "Coupon created");
      queryClient.invalidateQueries({ queryKey: ["admin-coupons"] });
      setOpen(false);
      setEditing(null);
      setForm(empty);
    },
    onError: (error) => toast.error(apiMessage(error)),
  });

  const toggle = useMutation({
    mutationFn: (coupon: Coupon) =>
      api(`/admin/coupons/${coupon.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !coupon.isActive }),
      }),
    onSuccess: () => {
      toast.success("Coupon updated");
      queryClient.invalidateQueries({ queryKey: ["admin-coupons"] });
    },
    onError: (error) => toast.error(apiMessage(error)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api(`/admin/coupons/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Coupon deleted");
      queryClient.invalidateQueries({ queryKey: ["admin-coupons"] });
    },
    onError: (error) => toast.error(apiMessage(error)),
  });

  const openEdit = (coupon: Coupon) => {
    setEditing(coupon);
    setForm({
      code: coupon.code,
      description: coupon.description ?? "",
      discountType: coupon.discountType,
      discountValue: String(coupon.discountValue),
      minimumOrderValue: String(coupon.minimumOrderValue),
      maximumDiscount: coupon.maximumDiscount ? String(coupon.maximumDiscount) : "",
      usageLimit: coupon.usageLimit ? String(coupon.usageLimit) : "",
      perUserLimit: coupon.perUserLimit ? String(coupon.perUserLimit) : "",
      startsAt: coupon.startsAt ? coupon.startsAt.slice(0, 10) : "",
      expiresAt: coupon.expiresAt ? coupon.expiresAt.slice(0, 10) : "",
      isActive: coupon.isActive,
    });
    setOpen(true);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Marketing"
        title="Coupons"
        description="Discount codes are validated again on the server at order creation — the frontend total is never trusted."
        actions={
          <Button
            size="sm"
            onClick={() => {
              setEditing(null);
              setForm(empty);
              setOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Create coupon
          </Button>
        }
      />

      {isLoading ? (
        <Skeleton className="h-72 rounded-2xl" />
      ) : (
        <AdminTable>
          <thead>
            <tr>
              <th className={thClass}>Code</th>
              <th className={thClass}>Discount</th>
              <th className={thClass}>Minimum</th>
              <th className={thClass}>Usage</th>
              <th className={thClass}>Expires</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {(coupons ?? []).map((coupon) => (
              <tr key={coupon.id} className="hover:bg-paper/50">
                <td className={tdClass}>
                  <p className="font-mono text-xs font-bold text-ink">{coupon.code}</p>
                  <p className="max-w-xs truncate text-[10px] text-ink-400">{coupon.description}</p>
                </td>
                <td className={tdClass}>
                  {coupon.discountType === "PERCENTAGE"
                    ? `${coupon.discountValue}%`
                    : formatINR(coupon.discountValue)}
                  {coupon.maximumDiscount ? (
                    <span className="block text-[10px] text-ink-400">max {formatINR(coupon.maximumDiscount)}</span>
                  ) : null}
                </td>
                <td className={tdClass}>{formatINR(coupon.minimumOrderValue)}</td>
                <td className={tdClass}>
                  {coupon.usedCount}
                  {coupon.usageLimit ? ` / ${coupon.usageLimit}` : ""}
                </td>
                <td className={tdClass}>{coupon.expiresAt ? formatDate(coupon.expiresAt) : "No expiry"}</td>
                <td className={tdClass}>
                  <AdminBadge tone={coupon.isActive ? "success" : "neutral"}>
                    {coupon.isActive ? "Active" : "Inactive"}
                  </AdminBadge>
                </td>
                <td className={tdClass}>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEdit(coupon)}
                      className="rounded-lg p-1.5 text-ink-400 hover:bg-ink/[0.05] hover:text-ink"
                      aria-label="Edit coupon"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => toggle.mutate(coupon)}
                      className="rounded-lg px-2 py-1 text-[10px] font-semibold text-ink-500 hover:bg-ink/[0.05]"
                    >
                      {coupon.isActive ? "Disable" : "Enable"}
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Delete coupon ${coupon.code}?`)) remove.mutate(coupon.id);
                      }}
                      className="rounded-lg p-1.5 text-ink-400 hover:bg-rose-50 hover:text-rose-600"
                      aria-label="Delete coupon"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </AdminTable>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit coupon" : "Create coupon"} className="max-w-xl">
        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label="Code *"
            value={form.code}
            onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })}
            placeholder="WELCOME10"
          />
          <Select
            label="Discount type"
            value={form.discountType}
            onChange={(event) => setForm({ ...form, discountType: event.target.value as CouponForm["discountType"] })}
          >
            <option value="PERCENTAGE">Percentage</option>
            <option value="FIXED">Fixed amount</option>
          </Select>
          <Input
            label={form.discountType === "PERCENTAGE" ? "Discount %" : "Discount ₹"}
            type="number"
            value={form.discountValue}
            onChange={(event) => setForm({ ...form, discountValue: event.target.value })}
          />
          <Input
            label="Maximum discount ₹"
            type="number"
            value={form.maximumDiscount}
            onChange={(event) => setForm({ ...form, maximumDiscount: event.target.value })}
            hint="Optional cap for percentage coupons."
          />
          <Input
            label="Minimum order ₹"
            type="number"
            value={form.minimumOrderValue}
            onChange={(event) => setForm({ ...form, minimumOrderValue: event.target.value })}
          />
          <Input
            label="Usage limit"
            type="number"
            value={form.usageLimit}
            onChange={(event) => setForm({ ...form, usageLimit: event.target.value })}
            hint="Leave blank for unlimited."
          />
          <Input
            label="Per-customer limit"
            type="number"
            value={form.perUserLimit}
            onChange={(event) => setForm({ ...form, perUserLimit: event.target.value })}
          />
          <Input
            label="Starts"
            type="date"
            value={form.startsAt}
            onChange={(event) => setForm({ ...form, startsAt: event.target.value })}
          />
          <Input
            label="Expires"
            type="date"
            value={form.expiresAt}
            onChange={(event) => setForm({ ...form, expiresAt: event.target.value })}
          />
          <div className="sm:col-span-2">
            <Textarea
              label="Description"
              rows={2}
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-ink-600 sm:col-span-2">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(event) => setForm({ ...form, isActive: event.target.checked })}
              className="h-4 w-4 accent-ink"
            />
            Active and redeemable
          </label>
        </div>
        <div className="mt-4 flex gap-2">
          <Button onClick={() => save.mutate()} loading={save.isPending} disabled={!form.code.trim() || !form.discountValue}>
            {editing ? "Save changes" : "Create coupon"}
          </Button>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
        </div>
      </Modal>
    </div>
  );
}
