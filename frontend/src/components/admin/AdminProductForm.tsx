"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { GripVertical, ImagePlus, Plus, Save, Trash2, Upload, X } from "lucide-react";
import { api, apiMessage } from "@/lib/api";
import type { Category, Product } from "@/types";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

interface VariantRow {
  key: string;
  id?: string;
  size: string;
  color: string;
  colorHex: string;
  sku: string;
  priceAdjustment: string;
  stock: string;
  isActive: boolean;
}

function newVariant(): VariantRow {
  return {
    key: Math.random().toString(36).slice(2),
    size: "",
    color: "",
    colorHex: "#111827",
    sku: "",
    priceAdjustment: "0",
    stock: "0",
    isActive: true,
  };
}

export function AdminProductForm({ initial }: { initial?: Product }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState("");

  const [form, setForm] = useState({
    name: initial?.name ?? "",
    slug: initial?.slug ?? "",
    description: initial?.description ?? "",
    shortDescription: initial?.shortDescription ?? "",
    brand: initial?.brand ?? "Hero Cycles",
    categoryId: initial?.category?.id ?? "",
    price: initial ? String(initial.price) : "",
    compareAtPrice: initial?.compareAtPrice ? String(initial.compareAtPrice) : "",
    sku: initial?.sku ?? "",
    material: initial?.material ?? "Aluminium",
    wheelSize: initial?.wheelSize ?? "700c",
    gearCount: initial?.gearCount ? String(initial.gearCount) : "",
    brakeType: initial?.brakeType ?? "Hydraulic disc",
    suspensionType: initial?.suspensionType ?? "Rigid",
    weight: initial?.weight ? String(initial.weight) : "",
    hsnCode: initial?.hsnCode ?? "87120010",
    gstRate: initial?.gstRate !== undefined ? String(initial.gstRate) : "5",
    isActive: initial?.isActive ?? true,
    isFeatured: initial?.isFeatured ?? false,
    isNewArrival: initial?.isNewArrival ?? false,
    isBestseller: initial?.isBestseller ?? false,
    tags: initial?.tags.join(", ") ?? "",
  });

  const [images, setImages] = useState<string[]>(initial?.images.map((image) => image.url) ?? []);
  const [variants, setVariants] = useState<VariantRow[]>(
    initial?.variants.length
      ? initial.variants.map((variant) => ({
          key: variant.id,
          id: variant.id,
          size: variant.size,
          color: variant.color,
          colorHex: variant.colorHex ?? "#111827",
          sku: variant.sku,
          priceAdjustment: String(variant.priceAdjustment),
          stock: String(variant.stock),
          isActive: variant.isActive,
        }))
      : [newVariant()],
  );

  const { data: categories } = useQuery<Category[]>({
    queryKey: ["admin-categories"],
    queryFn: () => api<Category[]>("/admin/categories"),
  });

  useEffect(() => {
    if (!form.categoryId && categories?.length && !initial) {
      setForm((current) => ({ ...current, categoryId: categories[0].id }));
    }
  }, [categories, form.categoryId, initial]);

  const save = useMutation({
    mutationFn: () => {
      const variantsPayload = variants.map((variant) => ({
        ...(variant.id ? { id: variant.id } : {}),
        size: variant.size.trim(),
        color: variant.color.trim(),
        colorHex: variant.colorHex,
        sku: variant.sku.trim() || undefined,
        priceAdjustment: Number(variant.priceAdjustment) || 0,
        stock: Number(variant.stock) || 0,
        isActive: variant.isActive,
      }));
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim() || undefined,
        description: form.description.trim(),
        shortDescription: form.shortDescription.trim() || undefined,
        brand: form.brand.trim(),
        categoryId: form.categoryId,
        price: Number(form.price),
        compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : null,
        sku: form.sku.trim(),
        material: form.material.trim() || undefined,
        wheelSize: form.wheelSize.trim() || undefined,
        gearCount: form.gearCount ? Number(form.gearCount) : null,
        brakeType: form.brakeType.trim() || undefined,
        suspensionType: form.suspensionType.trim() || undefined,
        weight: form.weight ? Number(form.weight) : null,
        hsnCode: form.hsnCode.trim() || "87120010",
        gstRate: form.gstRate === "" ? 5 : Number(form.gstRate),
        isActive: form.isActive,
        isFeatured: form.isFeatured,
        isNewArrival: form.isNewArrival,
        isBestseller: form.isBestseller,
        tags: form.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
        images: images.map((url) => ({ imageUrl: url })),
        variants: variantsPayload,
      };
      return initial
        ? api(`/admin/products/${initial.id}`, { method: "PATCH", body: JSON.stringify(payload) })
        : api("/admin/products", { method: "POST", body: JSON.stringify(payload) });
    },
    onSuccess: () => {
      toast.success(initial ? "Bicycle updated" : "Bicycle created");
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      router.push("/admin/products");
    },
    onError: (error) => toast.error(apiMessage(error)),
  });

  const uploadFiles = async (files: FileList | null) => {
    if (!files || !files.length) return;
    if (images.length + files.length > 8) {
      toast.error("Maximum 8 images per bicycle");
      return;
    }
    setUploading(true);
    try {
      const body = new FormData();
      Array.from(files).forEach((file) => body.append("images", file));
      const result = await api<{ urls: string[] }>("/admin/products/upload", {
        method: "POST",
        body,
      });
      setImages((current) => [...current, ...result.urls].slice(0, 8));
      toast.success("Images uploaded");
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const set = (key: keyof typeof form, value: string | boolean) =>
    setForm((current) => ({ ...current, [key]: value }));

  const obviousMissing =
    !form.name.trim() ||
    !form.description.trim() ||
    !form.categoryId ||
    !form.price ||
    !form.sku.trim() ||
    variants.some((variant) => !variant.size.trim() || !variant.color.trim());

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (obviousMissing) {
          toast.error("Please complete the required fields and every variant's size and colour");
          return;
        }
        save.mutate();
      }}
      className="pb-24"
    >
      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          <section className="rounded-2xl border border-ink/10 bg-white p-5">
            <h2 className="font-display text-lg font-semibold">Basic information</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Input
                  label="Bicycle name *"
                  value={form.name}
                  onChange={(event) => set("name", event.target.value)}
                  placeholder="e.g. Ridgefire 29 Trail"
                />
              </div>
              <Input
                label="URL slug"
                value={form.slug}
                onChange={(event) => set("slug", event.target.value)}
                placeholder="auto-generated if blank"
              />
              <Input
                label="Brand *"
                value={form.brand}
                onChange={(event) => set("brand", event.target.value)}
              />
              <div className="sm:col-span-2">
                <Textarea
                  label="Short description"
                  rows={2}
                  value={form.shortDescription}
                  onChange={(event) => set("shortDescription", event.target.value)}
                  placeholder="One or two lines shown on cards and search results"
                />
              </div>
              <div className="sm:col-span-2">
                <Textarea
                  label="Full description *"
                  rows={6}
                  value={form.description}
                  onChange={(event) => set("description", event.target.value)}
                  placeholder="Ride feel, intended terrain, key details. Separate paragraphs with a blank line."
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-ink/10 bg-white p-5">
            <h2 className="font-display text-lg font-semibold">Specifications</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <Select
                label="Category *"
                value={form.categoryId}
                onChange={(event) => set("categoryId", event.target.value)}
              >
                <option value="">Choose a category</option>
                {(categories ?? []).map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
              <Input label="Frame material" value={form.material} onChange={(event) => set("material", event.target.value)} />
              <Input label="Wheel size" value={form.wheelSize} onChange={(event) => set("wheelSize", event.target.value)} />
              <Input
                label="Gear count"
                type="number"
                min={0}
                value={form.gearCount}
                onChange={(event) => set("gearCount", event.target.value)}
              />
              <Input
                label="HSN Code"
                value={form.hsnCode}
                onChange={(event) => set("hsnCode", event.target.value)}
                placeholder="87120010"
              />
              <Input
                label="GST Rate (%)"
                type="number"
                min={0}
                max={28}
                step="0.5"
                value={form.gstRate}
                onChange={(event) => set("gstRate", event.target.value)}
              />
              <Input label="Brake type" value={form.brakeType} onChange={(event) => set("brakeType", event.target.value)} />
              <Input
                label="Suspension"
                value={form.suspensionType}
                onChange={(event) => set("suspensionType", event.target.value)}
              />
              <Input
                label="Weight (kg)"
                type="number"
                step="0.1"
                value={form.weight}
                onChange={(event) => set("weight", event.target.value)}
              />
              <div className="sm:col-span-2">
                <Input
                  label="Tags (comma separated)"
                  value={form.tags}
                  onChange={(event) => set("tags", event.target.value)}
                  placeholder="trail, 29er, hardtail"
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-ink/10 bg-white p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold">Images</h2>
                <p className="text-[11px] text-ink-400">Up to 8. First image is the card image. JPG/PNG/WEBP, max 5 MB.</p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInput.current?.click()}
                loading={uploading}
              >
                <Upload className="h-3.5 w-3.5" /> Upload
              </Button>
              <input
                ref={fileInput}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="hidden"
                onChange={(event) => uploadFiles(event.target.files)}
              />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {images.map((url, index) => (
                <div key={`${url}-${index}`} className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-ink/10 bg-paper">
                  <Image src={url} alt="" fill sizes="140px" className="object-cover" />
                  {index === 0 ? (
                    <span className="absolute left-1 top-1 rounded bg-ink/70 px-1.5 py-0.5 text-[9px] font-bold text-white">
                      MAIN
                    </span>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setImages((current) => current.filter((_, i) => i !== index))}
                    className="absolute right-1 top-1 rounded-full bg-white/90 p-1 text-ink-500 hover:text-rose-600"
                    aria-label="Remove image"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-ink/20 text-ink-400 transition hover:border-ink hover:text-ink"
              >
                <ImagePlus className="h-5 w-5" />
                <span className="text-[10px] font-medium">Add image</span>
              </button>
            </div>

            <div className="mt-3 flex gap-2">
              <input
                value={imageUrl}
                onChange={(event) => setImageUrl(event.target.value)}
                placeholder="…or paste an image URL"
                className="h-9 w-full rounded-lg border border-ink/15 bg-white px-3 text-xs outline-none focus:border-ink"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  if (!imageUrl.trim()) return;
                  if (images.length >= 8) return toast.error("Maximum 8 images");
                  setImages((current) => [...current, imageUrl.trim()]);
                  setImageUrl("");
                }}
              >
                Add URL
              </Button>
            </div>
          </section>

          <section className="rounded-2xl border border-ink/10 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold">Variants & stock</h2>
                <p className="text-[11px] text-ink-400">
                  Each size/colour combination has its own SKU and inventory. Existing variant stock is
                  adjusted, not replaced.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setVariants((current) => [...current, newVariant()])}
              >
                <Plus className="h-3.5 w-3.5" /> Add variant
              </Button>
            </div>

            <div className="mt-4 space-y-2">
              {variants.map((variant, index) => (
                <div key={variant.key} className="grid grid-cols-2 items-end gap-2 rounded-xl bg-paper/60 p-3 sm:grid-cols-7">
                  <Input
                    label={index === 0 ? "Size *" : ""}
                    value={variant.size}
                    placeholder="M / 54 / 16&quot;"
                    onChange={(event) =>
                      setVariants((current) =>
                        current.map((row) => (row.key === variant.key ? { ...row, size: event.target.value } : row)),
                      )
                    }
                  />
                  <Input
                    label={index === 0 ? "Colour *" : ""}
                    value={variant.color}
                    placeholder="Forest Green"
                    onChange={(event) =>
                      setVariants((current) =>
                        current.map((row) => (row.key === variant.key ? { ...row, color: event.target.value } : row)),
                      )
                    }
                  />
                  <div>
                    {index === 0 ? <span className="mb-1.5 block text-[13px] font-semibold text-ink-700">Swatch</span> : null}
                    <input
                      type="color"
                      value={variant.colorHex}
                      onChange={(event) =>
                        setVariants((current) =>
                          current.map((row) => (row.key === variant.key ? { ...row, colorHex: event.target.value } : row)),
                        )
                      }
                      className="h-11 w-full rounded-xl border border-ink/15 bg-white p-1"
                      aria-label="Colour swatch"
                    />
                  </div>
                  <Input
                    label={index === 0 ? "SKU" : ""}
                    value={variant.sku}
                    placeholder="auto"
                    onChange={(event) =>
                      setVariants((current) =>
                        current.map((row) => (row.key === variant.key ? { ...row, sku: event.target.value } : row)),
                      )
                    }
                  />
                  <Input
                    label={index === 0 ? "Price adj." : ""}
                    type="number"
                    value={variant.priceAdjustment}
                    onChange={(event) =>
                      setVariants((current) =>
                        current.map((row) =>
                          row.key === variant.key ? { ...row, priceAdjustment: event.target.value } : row,
                        ),
                      )
                    }
                  />
                  <Input
                    label={index === 0 ? "Stock" : ""}
                    type="number"
                    min={0}
                    value={variant.stock}
                    onChange={(event) =>
                      setVariants((current) =>
                        current.map((row) => (row.key === variant.key ? { ...row, stock: event.target.value } : row)),
                      )
                    }
                  />
                  <div className="flex items-center gap-2 pb-1">
                    <label className="flex items-center gap-1 text-[10px] text-ink-500">
                      <input
                        type="checkbox"
                        checked={variant.isActive}
                        onChange={(event) =>
                          setVariants((current) =>
                            current.map((row) =>
                              row.key === variant.key ? { ...row, isActive: event.target.checked } : row,
                            ),
                          )
                        }
                        className="h-3.5 w-3.5 accent-ink"
                      />
                      Active
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        if (variants.length === 1) return toast.error("A product needs at least one variant");
                        setVariants((current) => current.filter((row) => row.key !== variant.key));
                      }}
                      className="rounded-lg p-1.5 text-ink-400 hover:bg-rose-50 hover:text-rose-600"
                      aria-label="Remove variant"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-4">
          <section className="rounded-2xl border border-ink/10 bg-white p-5">
            <h2 className="font-display text-lg font-semibold">Pricing</h2>
            <div className="mt-4 space-y-3">
              <Input
                label="Selling price (₹) *"
                type="number"
                min={0}
                value={form.price}
                onChange={(event) => set("price", event.target.value)}
              />
              <Input
                label="Compare-at price (₹)"
                type="number"
                min={0}
                value={form.compareAtPrice}
                onChange={(event) => set("compareAtPrice", event.target.value)}
                hint="Shown struck through when higher than the selling price."
              />
              <Input
                label="Product SKU *"
                value={form.sku}
                onChange={(event) => set("sku", event.target.value)}
                hint="Variant SKUs can be auto-generated from this."
              />
            </div>
          </section>

          <section className="rounded-2xl border border-ink/10 bg-white p-5">
            <h2 className="font-display text-lg font-semibold">Visibility</h2>
            <div className="mt-3 space-y-2">
              {[
                { key: "isActive" as const, label: "Active — visible in the store" },
                { key: "isFeatured" as const, label: "Featured on the homepage" },
                { key: "isNewArrival" as const, label: "Mark as new arrival" },
                { key: "isBestseller" as const, label: "Mark as bestseller" },
              ].map((item) => (
                <label key={item.key} className="flex cursor-pointer items-center gap-2 text-xs text-ink-600">
                  <input
                    type="checkbox"
                    checked={form[item.key]}
                    onChange={(event) => set(item.key, event.target.checked)}
                    className="h-4 w-4 accent-ink"
                  />
                  {item.label}
                </label>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-ink/10 bg-white p-5">
            <h2 className="font-display text-lg font-semibold">Preview note</h2>
            <p className="mt-2 text-[11px] leading-relaxed text-ink-500">
              This is sample catalog data for development. Uploaded images fall back to local disk
              storage when Cloudinary is not configured.
            </p>
          </section>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-white/95 px-4 py-3 backdrop-blur lg:left-60 lg:px-8">
        <div className="flex items-center justify-between gap-3">
          <p className="hidden text-[11px] text-ink-400 sm:block">
            {initial ? `Editing ${initial.name}` : "New bicycle"}
          </p>
          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" onClick={() => router.push("/admin/products")}>
              Cancel
            </Button>
            <Button type="submit" loading={save.isPending}>
              <Save className="h-4 w-4" /> {initial ? "Save changes" : "Create bicycle"}
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}
