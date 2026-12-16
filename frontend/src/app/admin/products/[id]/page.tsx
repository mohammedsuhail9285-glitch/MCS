"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { api } from "@/lib/api";
import type { Product } from "@/types";
import { AdminProductForm } from "@/components/admin/AdminProductForm";
import { PageHeader } from "@/components/admin/ui";
import { Skeleton } from "@/components/ui/States";

export default function EditProductPage() {
  const params = useParams<{ id: string }>();
  const { data, isLoading } = useQuery<Product>({
    queryKey: ["admin-product", params.id],
    queryFn: () => api<Product>(`/admin/products/${params.id}`),
  });

  return (
    <div>
      <Link href="/admin/products" className="mb-3 inline-flex items-center gap-1 text-xs font-medium text-ink-500 hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" /> Products
      </Link>
      <PageHeader eyebrow="Catalog" title={data ? `Edit ${data.name}` : "Edit bicycle"} />
      {isLoading || !data ? (
        <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
          <Skeleton className="h-[600px] rounded-2xl" />
          <Skeleton className="h-[400px] rounded-2xl" />
        </div>
      ) : (
        <AdminProductForm key={data.id} initial={data} />
      )}
    </div>
  );
}
