"use client";

import { useEffect, useState } from "react";
import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import type { Category } from "@/types";
import { cn, formatINR } from "@/lib/utils";

export interface Facets {
  brands: string[];
  materials: string[];
  wheelSizes: string[];
  brakeTypes: string[];
  suspensionTypes: string[];
  gearCounts: number[];
  priceRange: { min: number; max: number };
}

export interface FilterValues {
  category: string;
  brands: string[];
  materials: string[];
  wheelSizes: string[];
  brakeTypes: string[];
  suspensionTypes: string[];
  gearCounts: string[];
  minPrice: string;
  maxPrice: string;
  availability: string;
}

const priceBands = [
  { label: "Under ₹25,000", min: "", max: "25000" },
  { label: "₹25,000 – ₹50,000", min: "25000", max: "50000" },
  { label: "₹50,000 – ₹1,00,000", min: "50000", max: "100000" },
  { label: "Above ₹1,00,000", min: "100000", max: "" },
];

function Section({
  title,
  children,
  defaultOpen = true,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-ink/10 py-4 last:border-b-0">
      <button
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between text-left"
        aria-expanded={open}
      >
        <span className="text-[13px] font-semibold text-ink">{title}</span>
        <ChevronDown className={cn("h-4 w-4 text-ink-400 transition", open && "rotate-180")} />
      </button>
      {open ? <div className="mt-3 space-y-2">{children}</div> : null}
    </div>
  );
}

function Check({
  label,
  checked,
  onChange,
  count,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
  count?: number;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-ink-600 transition hover:text-ink">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="h-4 w-4 rounded border-ink/25 text-ink accent-ink focus:ring-ink"
      />
      <span className="flex-1">{label}</span>
      {typeof count === "number" ? <span className="text-[11px] text-ink-400">{count}</span> : null}
    </label>
  );
}

export function FilterPanel({
  categories,
  facets,
  values,
  onChange,
  lockedCategory,
}: {
  categories: Category[];
  facets?: Facets;
  values: FilterValues;
  onChange: (next: Partial<FilterValues>) => void;
  lockedCategory?: string;
}) {
  const [priceMin, setPriceMin] = useState(values.minPrice);
  const [priceMax, setPriceMax] = useState(values.maxPrice);

  useEffect(() => {
    setPriceMin(values.minPrice);
    setPriceMax(values.maxPrice);
  }, [values.minPrice, values.maxPrice]);

  const toggleList = (key: "brands" | "materials" | "wheelSizes" | "brakeTypes" | "suspensionTypes" | "gearCounts", value: string) => {
    const current = values[key];
    const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
    onChange({ [key]: next } as Partial<FilterValues>);
  };

  const activeCount =
    values.brands.length +
    values.materials.length +
    values.wheelSizes.length +
    values.brakeTypes.length +
    values.suspensionTypes.length +
    values.gearCounts.length +
    (values.minPrice ? 1 : 0) +
    (values.maxPrice ? 1 : 0) +
    (values.availability ? 1 : 0) +
    (values.category && !lockedCategory ? 1 : 0);

  return (
    <div className="rounded-2xl border border-ink/10 bg-white/70 p-4">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <SlidersHorizontal className="h-4 w-4" /> Filters
          {activeCount > 0 ? (
            <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold text-paper">
              {activeCount}
            </span>
          ) : null}
        </span>
        {activeCount > 0 ? (
          <button
            onClick={() =>
              onChange({
                category: "",
                brands: [],
                materials: [],
                wheelSizes: [],
                brakeTypes: [],
                suspensionTypes: [],
                gearCounts: [],
                minPrice: "",
                maxPrice: "",
                availability: "",
              })
            }
            className="text-[11px] font-semibold text-ink-400 underline-offset-2 hover:text-ink hover:underline"
          >
            Clear all
          </button>
        ) : null}
      </div>

      {!lockedCategory ? (
        <Section title="Category">
          {categories.map((category) => (
            <label
              key={category.id}
              className="flex cursor-pointer items-center gap-2.5 text-[13px] text-ink-600 hover:text-ink"
            >
              <input
                type="radio"
                name="category"
                checked={values.category === category.slug}
                onChange={() => onChange({ category: category.slug })}
                className="h-4 w-4 accent-ink"
              />
              <span className="flex-1">{category.name}</span>
              {typeof category.productCount === "number" ? (
                <span className="text-[11px] text-ink-400">{category.productCount}</span>
              ) : null}
            </label>
          ))}
          <button
            onClick={() => onChange({ category: "" })}
            className="mt-1 text-[11px] font-medium text-ink-400 hover:text-ink"
          >
            All categories
          </button>
        </Section>
      ) : null}

      <Section title="Price">
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            inputMode="numeric"
            placeholder="Min"
            value={priceMin}
            onChange={(event) => setPriceMin(event.target.value)}
            className="h-9 w-full rounded-lg border border-ink/15 bg-white px-2.5 text-xs outline-none focus:border-ink"
            aria-label="Minimum price"
          />
          <input
            type="number"
            inputMode="numeric"
            placeholder="Max"
            value={priceMax}
            onChange={(event) => setPriceMax(event.target.value)}
            className="h-9 w-full rounded-lg border border-ink/15 bg-white px-2.5 text-xs outline-none focus:border-ink"
            aria-label="Maximum price"
          />
        </div>
        <button
          onClick={() => onChange({ minPrice: priceMin, maxPrice: priceMax })}
          className="w-full rounded-lg bg-ink py-2 text-xs font-semibold text-paper"
        >
          Apply price
        </button>
        <div className="space-y-1.5 pt-1">
          {priceBands.map((band) => (
            <button
              key={band.label}
              onClick={() => onChange({ minPrice: band.min, maxPrice: band.max })}
              className={cn(
                "block text-left text-[12px] transition",
                values.minPrice === band.min && values.maxPrice === band.max
                  ? "font-semibold text-ink"
                  : "text-ink-500 hover:text-ink",
              )}
            >
              {band.label}
            </button>
          ))}
        </div>
        {facets ? (
          <p className="pt-1 text-[10px] text-ink-400">
            Range in this collection: {formatINR(facets.priceRange.min)} –{" "}
            {formatINR(facets.priceRange.max)}
          </p>
        ) : null}
      </Section>

      <Section title="Availability">
        <Check
          label="In stock only"
          checked={values.availability === "in-stock"}
          onChange={() =>
            onChange({ availability: values.availability === "in-stock" ? "" : "in-stock" })
          }
        />
        <Check
          label="Show out of stock"
          checked={values.availability === "out-of-stock"}
          onChange={() =>
            onChange({ availability: values.availability === "out-of-stock" ? "" : "out-of-stock" })
          }
        />
      </Section>

      {facets?.brands.length ? (
        <Section title="Brand">
          {facets.brands.map((brand) => (
            <Check
              key={brand}
              label={brand}
              checked={values.brands.includes(brand)}
              onChange={() => toggleList("brands", brand)}
            />
          ))}
        </Section>
      ) : null}

      {facets?.materials.length ? (
        <Section title="Frame material" defaultOpen={false}>
          {facets.materials.map((material) => (
            <Check
              key={material}
              label={material}
              checked={values.materials.includes(material)}
              onChange={() => toggleList("materials", material)}
            />
          ))}
        </Section>
      ) : null}

      {facets?.wheelSizes.length ? (
        <Section title="Wheel size" defaultOpen={false}>
          {facets.wheelSizes.map((size) => (
            <Check
              key={size}
              label={size}
              checked={values.wheelSizes.includes(size)}
              onChange={() => toggleList("wheelSizes", size)}
            />
          ))}
        </Section>
      ) : null}

      {facets?.gearCounts.length ? (
        <Section title="Gears" defaultOpen={false}>
          {facets.gearCounts.map((count) => (
            <Check
              key={count}
              label={`${count}-speed`}
              checked={values.gearCounts.includes(String(count))}
              onChange={() => toggleList("gearCounts", String(count))}
            />
          ))}
        </Section>
      ) : null}

      {facets?.brakeTypes.length ? (
        <Section title="Brakes" defaultOpen={false}>
          {facets.brakeTypes.map((brake) => (
            <Check
              key={brake}
              label={brake}
              checked={values.brakeTypes.includes(brake)}
              onChange={() => toggleList("brakeTypes", brake)}
            />
          ))}
        </Section>
      ) : null}

      {facets?.suspensionTypes.length ? (
        <Section title="Suspension" defaultOpen={false}>
          {facets.suspensionTypes.map((suspension) => (
            <Check
              key={suspension}
              label={suspension}
              checked={values.suspensionTypes.includes(suspension)}
              onChange={() => toggleList("suspensionTypes", suspension)}
            />
          ))}
        </Section>
      ) : null}

      <div className="pt-4">
        <button
          onClick={() => {
            const event = new CustomEvent("cadence:close-filters");
            window.dispatchEvent(event);
          }}
          className="flex w-full items-center justify-center gap-2 rounded-full border border-ink/15 py-2.5 text-xs font-semibold lg:hidden"
        >
          <X className="h-3.5 w-3.5" /> Close filters
        </button>
      </div>
    </div>
  );
}
