"use client";

import { useMemo, useState, useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { SlidersHorizontal, X } from "lucide-react";
import { api, apiWithMeta } from "@/lib/api";
import type { Category, Product } from "@/types";
import { ProductCard } from "./ProductCard";
import { FilterPanel, type Facets, type FilterValues } from "./FilterPanel";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState, ProductCardSkeleton } from "@/components/ui/States";

export function ProductsBrowser({
  heading,
  subheading,
  lockedCategory,
  categoryName,
  mode = "catalog",
}: {
  heading?: string;
  subheading?: string;
  lockedCategory?: string;
  categoryName?: string;
  mode?: "catalog" | "search";
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    const close = () => setFiltersOpen(false);
    window.addEventListener("cadence:close-filters", close);
    return () => window.removeEventListener("cadence:close-filters", close);
  }, []);

  const filters: FilterValues = useMemo(
    () => ({
      category: lockedCategory || searchParams.get("category") || "",
      brands: searchParams.get("brand")?.split(",").filter(Boolean) ?? [],
      materials: searchParams.get("material")?.split(",").filter(Boolean) ?? [],
      wheelSizes: searchParams.get("wheelSize")?.split(",").filter(Boolean) ?? [],
      brakeTypes: searchParams.get("brakeType")?.split(",").filter(Boolean) ?? [],
      suspensionTypes: searchParams.get("suspensionType")?.split(",").filter(Boolean) ?? [],
      gearCounts: searchParams.get("gearCount")?.split(",").filter(Boolean) ?? [],
      minPrice: searchParams.get("minPrice") || "",
      maxPrice: searchParams.get("maxPrice") || "",
      availability: searchParams.get("availability") || "",
    }),
    [searchParams, lockedCategory],
  );

  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const sort = searchParams.get("sort") || "newest";
  const query = searchParams.get("q") || "";

  const updateParams = (updates: Record<string, string | undefined>, resetPage = true) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, value]) => {
      if (!value) params.delete(key);
      else params.set(key, value);
    });
    if (resetPage) params.delete("page");
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const updateFilters = (next: Partial<FilterValues>) => {
    const mapping: Record<keyof FilterValues, string> = {
      category: "category",
      brands: "brand",
      materials: "material",
      wheelSizes: "wheelSize",
      brakeTypes: "brakeType",
      suspensionTypes: "suspensionType",
      gearCounts: "gearCount",
      minPrice: "minPrice",
      maxPrice: "maxPrice",
      availability: "availability",
    };
    const updates: Record<string, string | undefined> = {};
    for (const [key, value] of Object.entries(next) as [keyof FilterValues, FilterValues[keyof FilterValues]][]) {
      const param = mapping[key];
      if (key === "category" && lockedCategory) continue;
      if (Array.isArray(value)) updates[param] = value.length ? value.join(",") : undefined;
      else updates[param] = value || undefined;
    }
    updateParams(updates);
  };

  const apiQuery = useMemo(() => {
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", "12");
    params.set("sort", sort);
    if (filters.category) params.set("category", filters.category);
    if (filters.brands.length) params.set("brand", filters.brands.join(","));
    if (filters.materials.length) params.set("material", filters.materials.join(","));
    if (filters.wheelSizes.length) params.set("wheelSize", filters.wheelSizes.join(","));
    if (filters.brakeTypes.length) params.set("brakeType", filters.brakeTypes.join(","));
    if (filters.suspensionTypes.length) params.set("suspensionType", filters.suspensionTypes.join(","));
    if (filters.gearCounts.length) params.set("gearCount", filters.gearCounts.join(","));
    if (filters.minPrice) params.set("minPrice", filters.minPrice);
    if (filters.maxPrice) params.set("maxPrice", filters.maxPrice);
    if (filters.availability) params.set("availability", filters.availability);
    if (query) params.set("search", query);
    ["featured", "newArrival", "bestseller", "onSale"].forEach((flag) => {
      const value = searchParams.get(flag);
      if (value === "true") params.set(flag, "true");
    });
    return params.toString();
  }, [filters, page, sort, query, searchParams]);

  const { data: productResult, isLoading, isError, error } = useQuery({
    queryKey: ["products", apiQuery],
    queryFn: () => apiWithMeta<Product[]>(`/products?${apiQuery}`),
  });
  const products = productResult?.data;
  const total = productResult?.meta?.total ?? products?.length ?? 0;

  const { data: categories } = useQuery<Category[]>({
    queryKey: ["categories"],
    queryFn: () => api<Category[]>("/categories"),
    staleTime: 5 * 60_000,
  });

  const { data: facets } = useQuery<Facets>({
    queryKey: ["facets", filters.category],
    queryFn: () =>
      api<Facets>(`/products/facets${filters.category ? `?category=${filters.category}` : ""}`),
    staleTime: 5 * 60_000,
  });

  const totalCount = total;
  const totalPages = productResult?.meta?.totalPages ?? Math.max(1, Math.ceil(totalCount / 12));

  const activeChips: { label: string; onRemove: () => void }[] = [];
  if (filters.category && !lockedCategory) {
    activeChips.push({
      label: (categoryName || filters.category.replace(/-/g, " ")).replace(/\b\w/g, (char) => char.toUpperCase()),
      onRemove: () => updateFilters({ category: "" }),
    });
  }
  filters.brands.forEach((brand) =>
    activeChips.push({ label: brand, onRemove: () => updateFilters({ brands: filters.brands.filter((b) => b !== brand) }) }),
  );
  filters.materials.forEach((material) =>
    activeChips.push({
      label: material,
      onRemove: () => updateFilters({ materials: filters.materials.filter((m) => m !== material) }),
    }),
  );
  filters.wheelSizes.forEach((size) =>
    activeChips.push({
      label: size,
      onRemove: () => updateFilters({ wheelSizes: filters.wheelSizes.filter((s) => s !== size) }),
    }),
  );
  filters.brakeTypes.forEach((brake) =>
    activeChips.push({
      label: brake,
      onRemove: () => updateFilters({ brakeTypes: filters.brakeTypes.filter((b) => b !== brake) }),
    }),
  );
  filters.suspensionTypes.forEach((suspension) =>
    activeChips.push({
      label: suspension,
      onRemove: () =>
        updateFilters({ suspensionTypes: filters.suspensionTypes.filter((s) => s !== suspension) }),
    }),
  );
  filters.gearCounts.forEach((gear) =>
    activeChips.push({
      label: `${gear}-speed`,
      onRemove: () => updateFilters({ gearCounts: filters.gearCounts.filter((g) => g !== gear) }),
    }),
  );
  if (filters.availability) {
    activeChips.push({
      label: filters.availability === "in-stock" ? "In stock" : "Out of stock",
      onRemove: () => updateFilters({ availability: "" }),
    });
  }
  if (filters.minPrice || filters.maxPrice) {
    activeChips.push({
      label: `₹${filters.minPrice || "0"} – ₹${filters.maxPrice || "any"}`,
      onRemove: () => updateFilters({ minPrice: "", maxPrice: "" }),
    });
  }
  if (searchParams.get("newArrival") === "true") {
    activeChips.push({ label: "New arrivals", onRemove: () => updateParams({ newArrival: undefined }) });
  }
  if (searchParams.get("bestseller") === "true") {
    activeChips.push({ label: "Bestsellers", onRemove: () => updateParams({ bestseller: undefined }) });
  }
  if (searchParams.get("featured") === "true") {
    activeChips.push({ label: "Featured", onRemove: () => updateParams({ featured: undefined }) });
  }

  const categoryLabel = (categoryName || filters.category.replace(/-/g, " "))
    .replace(/\b\w/g, (char) => char.toUpperCase());
  const title =
    heading ??
    (mode === "search"
      ? `Results for “${query}”`
      : filters.category
        ? categoryLabel
        : "All bicycles");
  const sortValue = sort;

  return (
    <div className="container-x py-8 lg:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/10 pb-6">
        <div>
          <p className="eyebrow">{mode === "search" ? "Search" : "The collection"}</p>
          <h1 className="mt-2 font-display text-3xl font-semibold capitalize tracking-tight sm:text-4xl">
            {title}
          </h1>
          {subheading ? (
            <p className="mt-2 max-w-2xl text-sm text-ink-500">{subheading}</p>
          ) : (
            <p className="mt-2 text-sm text-ink-400">
              {isLoading ? "Loading bicycles…" : `${totalCount} bicycles`}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFiltersOpen(true)}
            className="flex h-10 items-center gap-2 rounded-full border border-ink/15 px-4 text-xs font-semibold lg:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
            {activeChips.length ? (
              <span className="rounded-full bg-ink px-1.5 text-[10px] text-paper">{activeChips.length}</span>
            ) : null}
          </button>
          <label className="flex items-center gap-2 text-xs text-ink-500">
            <span className="hidden sm:inline">Sort</span>
            <select
              value={sortValue}
              onChange={(event) => updateParams({ sort: event.target.value })}
              className="h-10 rounded-full border border-ink/15 bg-white px-3 text-xs font-semibold text-ink outline-none focus:border-ink"
              aria-label="Sort products"
            >
              <option value="newest">Newest</option>
              <option value="popular">Most popular</option>
              <option value="rating">Top rated</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
            </select>
          </label>
        </div>
      </div>

      {activeChips.length ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {activeChips.map((chip) => (
            <button
              key={chip.label}
              onClick={chip.onRemove}
              className="flex items-center gap-1.5 rounded-full bg-ink/[0.06] px-3 py-1.5 text-[11px] font-medium text-ink-700 transition hover:bg-ink/[0.1]"
            >
              {chip.label} <X className="h-3 w-3" />
            </button>
          ))}
          <button
            onClick={() =>
              updateParams({
                category: undefined,
                brand: undefined,
                material: undefined,
                wheelSize: undefined,
                brakeType: undefined,
                suspensionType: undefined,
                gearCount: undefined,
                minPrice: undefined,
                maxPrice: undefined,
                availability: undefined,
                newArrival: undefined,
                bestseller: undefined,
                featured: undefined,
              })
            }
            className="px-2 text-[11px] font-semibold text-ink-400 hover:text-ink"
          >
            Clear all
          </button>
        </div>
      ) : null}

      <div className="mt-6 grid gap-8 lg:grid-cols-[250px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-24">
            <FilterPanel
              categories={categories ?? []}
              facets={facets}
              values={filters}
              onChange={updateFilters}
              lockedCategory={lockedCategory}
            />
          </div>
        </aside>

        <div>
          {isLoading ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <ProductCardSkeleton key={index} />
              ))}
            </div>
          ) : isError ? (
            <EmptyState
              title="We couldn't load bicycles"
              description={(error as Error)?.message || "Please refresh the page and try again."}
            />
          ) : products && products.length > 0 ? (
            <>
              <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 xl:grid-cols-3">
                {products.map((product, index) => (
                  <ProductCard key={product.id} product={product} priority={index < 3} />
                ))}
              </div>
              {totalPages > 1 ? (
                <div className="mt-12">
                  <Pagination page={page} totalPages={totalPages} onChange={(next) => updateParams({ page: String(next) }, false)} />
                </div>
              ) : null}
            </>
          ) : (
            <EmptyState
              title="No bicycles match those filters"
              description="Try widening your price range or clearing a filter — the right ride is out there."
              action={
                <button
                  onClick={() =>
                    updateParams({
                      category: lockedCategory ? undefined : undefined,
                      brand: undefined,
                      material: undefined,
                      wheelSize: undefined,
                      brakeType: undefined,
                      suspensionType: undefined,
                      gearCount: undefined,
                      minPrice: undefined,
                      maxPrice: undefined,
                      availability: undefined,
                    })
                  }
                  className="btn-primary"
                >
                  Clear all filters
                </button>
              }
            />
          )}
        </div>
      </div>

      {filtersOpen ? (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <div className="absolute inset-0 bg-ink/50 backdrop-blur-sm" onClick={() => setFiltersOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[90%] max-w-sm overflow-y-auto bg-paper p-4 shadow-lift">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-display text-xl font-semibold">Filters</p>
              <button
                onClick={() => setFiltersOpen(false)}
                className="rounded-full p-2 hover:bg-ink/[0.06]"
                aria-label="Close filters"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <FilterPanel
              categories={categories ?? []}
              facets={facets}
              values={filters}
              onChange={updateFilters}
              lockedCategory={lockedCategory}
            />
            <button
              onClick={() => setFiltersOpen(false)}
              className="sticky bottom-3 mt-4 w-full rounded-full bg-ink py-3 text-sm font-semibold text-paper"
            >
              Show {totalCount} bicycles
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
