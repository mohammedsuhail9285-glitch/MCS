"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowDownUp, Boxes, History, Search } from "lucide-react";
import { api, apiMessage, apiWithMeta } from "@/lib/api";
import type { InventoryItem } from "@/types";
import { formatDate } from "@/lib/utils";
import { PageHeader, AdminTable, thClass, tdClass, AdminBadge } from "@/components/admin/ui";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/States";

interface Movement {
  id: string;
  changeAmount: number;
  reason: string;
  referenceId: string | null;
  note: string | null;
  createdAt: string;
  variant: { product: { name: string; sku: string }; size: string; color: string; sku: string };
}

export default function AdminInventoryPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"stock" | "movements">("stock");
  const [search, setSearch] = useState("");
  const [applied, setApplied] = useState("");
  const [lowStock, setLowStock] = useState(false);
  const [adjusting, setAdjusting] = useState<InventoryItem | null>(null);
  const [change, setChange] = useState("10");
  const [reason, setReason] = useState("RESTOCK");
  const [note, setNote] = useState("");

  const query = new URLSearchParams({ page: "1", limit: "100" });
  if (applied) query.set("search", applied);
  if (lowStock) query.set("lowStock", "true");

  const { data: inventory, isLoading } = useQuery({
    queryKey: ["admin-inventory", query.toString()],
    queryFn: () => apiWithMeta<InventoryItem[]>(`/admin/inventory?${query.toString()}`),
    enabled: tab === "stock",
  });

  const { data: movements, isLoading: movementsLoading } = useQuery({
    queryKey: ["admin-movements"],
    queryFn: () => apiWithMeta<Movement[]>("/admin/inventory/movements?limit=100"),
    enabled: tab === "movements",
  });

  const adjust = useMutation({
    mutationFn: (item: InventoryItem) =>
      api(`/admin/inventory/${item.variantId}/stock`, {
        method: "PATCH",
        body: JSON.stringify({ change: Number(change), reason, note: note || undefined }),
      }),
    onSuccess: () => {
      toast.success("Stock updated and movement recorded");
      queryClient.invalidateQueries({ queryKey: ["admin-inventory"] });
      queryClient.invalidateQueries({ queryKey: ["admin-movements"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      setAdjusting(null);
      setNote("");
    },
    onError: (error) => toast.error(apiMessage(error)),
  });

  return (
    <div>
      <PageHeader
        eyebrow="Operations"
        title="Inventory"
        description="Every stock change is recorded as an inventory movement with a reason. Checkout decrements stock atomically to prevent overselling."
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1 rounded-full border border-ink/10 bg-white p-1">
          <button
            onClick={() => setTab("stock")}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
              tab === "stock" ? "bg-ink text-paper" : "text-ink-500"
            }`}
          >
            <Boxes className="h-3.5 w-3.5" /> Stock
          </button>
          <button
            onClick={() => setTab("movements")}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
              tab === "movements" ? "bg-ink text-paper" : "text-ink-500"
            }`}
          >
            <History className="h-3.5 w-3.5" /> Movements
          </button>
        </div>
        {tab === "stock" ? (
          <div className="flex items-center gap-2">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                setApplied(search.trim());
              }}
              className="flex h-9 items-center gap-2 rounded-full border border-ink/15 bg-white px-3"
            >
              <Search className="h-3.5 w-3.5 text-ink-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Product or SKU"
                className="h-full w-36 bg-transparent text-xs outline-none sm:w-52"
              />
            </form>
            <label className="flex items-center gap-1.5 text-[11px] text-ink-600">
              <input
                type="checkbox"
                checked={lowStock}
                onChange={(event) => setLowStock(event.target.checked)}
                className="h-3.5 w-3.5 accent-ink"
              />
              Low stock only
            </label>
          </div>
        ) : null}
      </div>

      {tab === "stock" ? (
        isLoading ? (
          <Skeleton className="h-80 rounded-2xl" />
        ) : (
          <AdminTable>
            <thead>
              <tr>
                <th className={thClass}>Bicycle</th>
                <th className={thClass}>Variant</th>
                <th className={thClass}>SKU</th>
                <th className={thClass}>On hand</th>
                <th className={thClass}>Reserved</th>
                <th className={thClass}>Available</th>
                <th className={thClass}>Updated</th>
                <th className={thClass}>Adjust</th>
              </tr>
            </thead>
            <tbody>
              {(inventory?.data ?? []).map((item) => (
                <tr key={item.id} className="hover:bg-paper/50">
                  <td className={tdClass}>
                    <p className="text-xs font-semibold text-ink">{item.variant.product.name}</p>
                    <p className="text-[10px] text-ink-400">{item.variant.product.category.name}</p>
                  </td>
                  <td className={tdClass}>
                    {item.variant.size} · {item.variant.color}
                    {!item.variant.isActive ? <span className="ml-1 text-[9px] text-ink-400">(inactive)</span> : null}
                  </td>
                  <td className={tdClass}>{item.variant.sku}</td>
                  <td className={tdClass}>{item.quantity}</td>
                  <td className={tdClass}>{item.reservedQuantity}</td>
                  <td className={tdClass}>
                    <AdminBadge tone={item.available <= 0 ? "danger" : item.available <= 3 ? "warning" : "success"}>
                      {item.available}
                    </AdminBadge>
                  </td>
                  <td className={tdClass}>{formatDate(item.updatedAt)}</td>
                  <td className={tdClass}>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setAdjusting(item);
                        setChange("10");
                        setReason("RESTOCK");
                      }}
                    >
                      <ArrowDownUp className="h-3 w-3" /> Adjust
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </AdminTable>
        )
      ) : movementsLoading ? (
        <Skeleton className="h-80 rounded-2xl" />
      ) : (
        <AdminTable>
          <thead>
            <tr>
              <th className={thClass}>Date</th>
              <th className={thClass}>Bicycle</th>
              <th className={thClass}>Variant</th>
              <th className={thClass}>Change</th>
              <th className={thClass}>Reason</th>
              <th className={thClass}>Note</th>
            </tr>
          </thead>
          <tbody>
            {(movements?.data ?? []).map((movement) => (
              <tr key={movement.id} className="hover:bg-paper/50">
                <td className={tdClass}>{formatDate(movement.createdAt, true)}</td>
                <td className={tdClass}>{movement.variant.product.name}</td>
                <td className={tdClass}>
                  {movement.variant.size} · {movement.variant.color}
                </td>
                <td className={`${tdClass} font-semibold ${movement.changeAmount < 0 ? "text-rose-600" : "text-emerald-700"}`}>
                  {movement.changeAmount > 0 ? "+" : ""}
                  {movement.changeAmount}
                </td>
                <td className={tdClass}>{movement.reason}</td>
                <td className={tdClass}>{movement.note ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </AdminTable>
      )}

      <Modal open={Boolean(adjusting)} onClose={() => setAdjusting(null)} title="Adjust stock">
        {adjusting ? (
          <div>
            <div className="rounded-xl bg-paper p-3 text-xs">
              <p className="font-semibold">{adjusting.variant.product.name}</p>
              <p className="text-ink-400">
                {adjusting.variant.size} · {adjusting.variant.color} · {adjusting.variant.sku}
              </p>
              <p className="mt-1">
                Current on-hand quantity: <strong>{adjusting.quantity}</strong>
              </p>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Input
                label="Change (+/-)"
                type="number"
                value={change}
                onChange={(event) => setChange(event.target.value)}
                hint="Use a negative number to reduce stock."
              />
              <label className="block">
                <span className="label">Reason</span>
                <select
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  className="input"
                >
                  {["RESTOCK", "ADJUSTMENT", "RETURN", "SALE", "RESERVATION", "RELEASE"].map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>
              <div className="sm:col-span-2">
                <Input
                  label="Note (optional)"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Supplier delivery, stock count correction…"
                />
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <Button
                onClick={() => adjust.mutate(adjusting)}
                loading={adjust.isPending}
                disabled={!Number(change)}
              >
                Save adjustment
              </Button>
              <Button variant="ghost" onClick={() => setAdjusting(null)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
