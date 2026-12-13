"use client";

import { useState } from "react";
import Image from "next/image";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { api, apiMessage } from "@/lib/api";
import type { Category } from "@/types";
import { PageHeader, AdminTable, thClass, tdClass, AdminBadge } from "@/components/admin/ui";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/States";

interface CategoryForm {
  name: string;
  slug: string;
  description: string;
  image: string;
  sortOrder: string;
  isActive: boolean;
}

const emptyForm: CategoryForm = {
  name: "",
  slug: "",
  description: "",
  image: "",
  sortOrder: "0",
  isActive: true,
};

export default function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState<CategoryForm>(emptyForm);

  const { data: categories, isLoading } = useQuery<Category[]>({
    queryKey: ["admin-categories"],
    queryFn: () => api<Category[]>("/admin/categories"),
  });

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim() || undefined,
        description: form.description.trim() || undefined,
        image: form.image.trim() || undefined,
        sortOrder: Number(form.sortOrder) || 0,
        isActive: form.isActive,
      };
      return editing
        ? api(`/admin/categories/${editing.id}`, { method: "PATCH", body: JSON.stringify(payload) })
        : api("/admin/categories", { method: "POST", body: JSON.stringify(payload) });
    },
    onSuccess: () => {
      toast.success(editing ? "Category updated" : "Category created");
      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      setOpen(false);
      setEditing(null);
      setForm(emptyForm);
    },
    onError: (error) => toast.error(apiMessage(error)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api(`/admin/categories/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Category deleted");
      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
    onError: (error) => toast.error(apiMessage(error)),
  });

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setOpen(true);
  };

  const openEdit = (category: Category) => {
    setEditing(category);
    setForm({
      name: category.name,
      slug: category.slug,
      description: category.description ?? "",
      image: category.image ?? "",
      sortOrder: String(category.sortOrder),
      isActive: category.isActive,
    });
    setOpen(true);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Catalog"
        title="Categories"
        description="Control the collections shown in navigation and filters. Categories with products cannot be deleted."
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" /> Add category
          </Button>
        }
      />

      {isLoading ? (
        <Skeleton className="h-72 rounded-2xl" />
      ) : (
        <AdminTable>
          <thead>
            <tr>
              <th className={thClass}>Category</th>
              <th className={thClass}>Slug</th>
              <th className={thClass}>Products</th>
              <th className={thClass}>Order</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {(categories ?? []).map((category) => (
              <tr key={category.id} className="hover:bg-paper/50">
                <td className={tdClass}>
                  <div className="flex items-center gap-3">
                    <div className="relative h-10 w-12 shrink-0 overflow-hidden rounded-lg bg-paper">
                      {category.image ? (
                        <Image src={category.image} alt="" fill sizes="48px" className="object-cover" />
                      ) : null}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-ink">{category.name}</p>
                      <p className="max-w-xs truncate text-[10px] text-ink-400">{category.description}</p>
                    </div>
                  </div>
                </td>
                <td className={tdClass}>/{category.slug}</td>
                <td className={tdClass}>{category.productCount ?? 0}</td>
                <td className={tdClass}>{category.sortOrder}</td>
                <td className={tdClass}>
                  <AdminBadge tone={category.isActive ? "success" : "neutral"}>
                    {category.isActive ? "Active" : "Hidden"}
                  </AdminBadge>
                </td>
                <td className={tdClass}>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEdit(category)}
                      className="rounded-lg p-1.5 text-ink-400 hover:bg-ink/[0.05] hover:text-ink"
                      aria-label="Edit category"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Delete ${category.name}?`)) remove.mutate(category.id);
                      }}
                      className="rounded-lg p-1.5 text-ink-400 hover:bg-rose-50 hover:text-rose-600"
                      aria-label="Delete category"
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

      <Modal
        open={open}
        onClose={() => {
          setOpen(false);
          setEditing(null);
        }}
        title={editing ? "Edit category" : "Add category"}
      >
        <div className="grid gap-3">
          <Input label="Name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          <Input
            label="Slug"
            value={form.slug}
            onChange={(event) => setForm({ ...form, slug: event.target.value })}
            hint="Auto-generated if left blank."
          />
          <Textarea
            label="Description"
            rows={3}
            value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
          />
          <Input
            label="Image URL"
            value={form.image}
            onChange={(event) => setForm({ ...form, image: event.target.value })}
            placeholder="/images/categories/mountain.jpg"
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Sort order"
              type="number"
              value={form.sortOrder}
              onChange={(event) => setForm({ ...form, sortOrder: event.target.value })}
            />
            <label className="flex items-center gap-2 self-end pb-2 text-xs text-ink-600">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(event) => setForm({ ...form, isActive: event.target.checked })}
                className="h-4 w-4 accent-ink"
              />
              Active
            </label>
          </div>
          <div className="mt-1 flex gap-2">
            <Button onClick={() => save.mutate()} loading={save.isPending} disabled={!form.name.trim()}>
              {editing ? "Save changes" : "Create category"}
            </Button>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
