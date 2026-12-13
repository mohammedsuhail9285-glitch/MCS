"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { MapPin, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { api, apiMessage } from "@/lib/api";
import { addressSchema, type AddressValues } from "@/lib/validators";
import type { Address } from "@/types";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { EmptyState, Skeleton } from "@/components/ui/States";

export default function AddressesPage() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Address | null>(null);

  const { data: addresses, isLoading } = useQuery<Address[]>({
    queryKey: ["addresses"],
    queryFn: () => api<Address[]>("/addresses"),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AddressValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: { country: "India", label: "Home" },
  });

  const save = useMutation({
    mutationFn: (values: AddressValues) =>
      editing
        ? api<Address>(`/addresses/${editing.id}`, { method: "PATCH", body: JSON.stringify(values) })
        : api<Address>("/addresses", { method: "POST", body: JSON.stringify(values) }),
    onSuccess: () => {
      toast.success(editing ? "Address updated" : "Address added");
      queryClient.invalidateQueries({ queryKey: ["addresses"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      setModalOpen(false);
      setEditing(null);
      reset({ country: "India", label: "Home" });
    },
    onError: (error) => toast.error(apiMessage(error)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api(`/addresses/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Address removed");
      queryClient.invalidateQueries({ queryKey: ["addresses"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (error) => toast.error(apiMessage(error)),
  });

  const setDefault = useMutation({
    mutationFn: (id: string) => api(`/addresses/${id}/default`, { method: "POST" }),
    onSuccess: () => {
      toast.success("Default address updated");
      queryClient.invalidateQueries({ queryKey: ["addresses"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (error) => toast.error(apiMessage(error)),
  });

  const openAdd = () => {
    setEditing(null);
    reset({ country: "India", label: "Home" });
    setModalOpen(true);
  };

  const openEdit = (address: Address) => {
    setEditing(address);
    reset({
      label: address.label ?? "Home",
      fullName: address.fullName,
      phone: address.phone,
      addressLine1: address.addressLine1,
      addressLine2: address.addressLine2 ?? "",
      city: address.city,
      state: address.state,
      postalCode: address.postalCode,
      country: address.country,
      isDefault: address.isDefault,
    });
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Delivery</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">Addresses</h1>
          <p className="mt-1 text-sm text-ink-400">Manage where your bicycles are delivered.</p>
        </div>
        <Button onClick={openAdd} size="sm">
          <Plus className="h-4 w-4" /> Add address
        </Button>
      </div>

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {[0, 1].map((key) => (
            <Skeleton key={key} className="h-48 rounded-2xl" />
          ))}
        </div>
      ) : addresses && addresses.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {addresses.map((address) => (
            <div key={address.id} className="flex flex-col rounded-2xl border border-ink/10 bg-white p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-ink-400" />
                  <p className="text-sm font-semibold">{address.label || "Address"}</p>
                  {address.isDefault ? (
                    <span className="rounded-full bg-lime px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide">
                      Default
                    </span>
                  ) : null}
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => openEdit(address)}
                    className="rounded-full p-2 text-ink-400 hover:bg-ink/[0.05] hover:text-ink"
                    aria-label="Edit address"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => {
                      if (confirm("Remove this address?")) remove.mutate(address.id);
                    }}
                    className="rounded-full p-2 text-ink-400 hover:bg-rose-50 hover:text-rose-600"
                    aria-label="Delete address"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="mt-3 flex-1 text-xs leading-relaxed text-ink-500">
                <p className="text-sm font-medium text-ink-700">{address.fullName}</p>
                <p>{address.phone}</p>
                <p className="mt-1">
                  {address.addressLine1}
                  {address.addressLine2 ? `, ${address.addressLine2}` : ""}
                </p>
                <p>
                  {address.city}, {address.state} {address.postalCode}
                </p>
                <p>{address.country}</p>
              </div>
              {!address.isDefault ? (
                <button
                  onClick={() => setDefault.mutate(address.id)}
                  className="mt-3 flex items-center gap-1.5 text-[11px] font-semibold text-ink-400 hover:text-ink"
                >
                  <Star className="h-3 w-3" /> Make default
                </button>
              ) : null}
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<MapPin className="h-8 w-8" />}
          title="No addresses saved"
          description="Add a delivery address to speed up checkout."
          action={<Button onClick={openAdd}>Add your first address</Button>}
        />
      )}

      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        title={editing ? "Edit address" : "Add address"}
        className="max-w-xl"
      >
        <form onSubmit={handleSubmit((values) => save.mutate(values))} className="grid gap-3 sm:grid-cols-2">
          <Input label="Label" placeholder="Home, Work…" {...register("label")} />
          <Input label="Full name" {...register("fullName")} error={errors.fullName?.message} />
          <Input label="Phone" {...register("phone")} error={errors.phone?.message} />
          <Input label="Postal code" {...register("postalCode")} error={errors.postalCode?.message} />
          <div className="sm:col-span-2">
            <Input label="Address line 1" {...register("addressLine1")} error={errors.addressLine1?.message} />
          </div>
          <div className="sm:col-span-2">
            <Input label="Address line 2 (optional)" {...register("addressLine2")} />
          </div>
          <Input label="City" {...register("city")} error={errors.city?.message} />
          <Input label="State" {...register("state")} error={errors.state?.message} />
          <Input label="Country" {...register("country")} error={errors.country?.message} />
          <label className="flex items-center gap-2 self-end pb-2 text-xs text-ink-600">
            <input type="checkbox" {...register("isDefault")} className="h-4 w-4 accent-ink" />
            Set as default
          </label>
          <div className="mt-2 flex gap-2 sm:col-span-2">
            <Button type="submit" loading={isSubmitting || save.isPending}>
              {editing ? "Save changes" : "Add address"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setModalOpen(false);
                setEditing(null);
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
