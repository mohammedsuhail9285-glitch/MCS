"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AdminProductForm } from "@/components/admin/AdminProductForm";
import { PageHeader } from "@/components/admin/ui";

export default function CreateProductPage() {
  return (
    <div>
      <Link href="/admin/products" className="mb-3 inline-flex items-center gap-1 text-xs font-medium text-ink-500 hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" /> Products
      </Link>
      <PageHeader
        eyebrow="Catalog"
        title="Add a bicycle"
        description="Create a new listing with variants, inventory and images. Required fields are marked with an asterisk."
      />
      <AdminProductForm />
    </div>
  );
}
