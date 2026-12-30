"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Search, X } from "lucide-react";
import { api } from "@/lib/api";
import { useUIStore } from "@/store/ui";
import { formatINR } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface Suggestion {
  name: string;
  slug: string;
  price: number;
  image: string | null;
  category: { name: string; slug: string };
}

const popular = [
  { label: "Mountain bikes", href: "/products?category=mountain-bikes" },
  { label: "Road bikes", href: "/products?category=road-bikes" },
  { label: "Electric bikes", href: "/products?category=electric-bikes" },
  { label: "Kids' bikes", href: "/products?category=kids-bikes" },
];

export function SearchOverlay() {
  const { searchOpen, setSearch } = useUIStore();
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (searchOpen) {
      const timer = setTimeout(() => inputRef.current?.focus(), 80);
      return () => clearTimeout(timer);
    }
    setQuery("");
    return undefined;
  }, [searchOpen]);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 250);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSearch(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [setSearch]);

  useEffect(() => {
    document.body.style.overflow = searchOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [searchOpen]);

  const { data: suggestions = [], isFetching } = useQuery<Suggestion[]>({
    queryKey: ["suggestions", debounced],
    queryFn: () => api<Suggestion[]>(`/products/suggestions?q=${encodeURIComponent(debounced)}`),
    enabled: searchOpen && debounced.length >= 2,
    staleTime: 30_000,
  });

  if (!searchOpen) return null;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!query.trim()) return;
    setSearch(false);
    router.push(`/search?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <div className="fixed inset-0 z-[75]">
      <div className="absolute inset-0 bg-ink/50 backdrop-blur-sm" onClick={() => setSearch(false)} />
      <div
        className={cn(
          "relative mx-auto max-h-[92vh] w-full max-w-3xl overflow-y-auto bg-paper p-4 shadow-lift animate-fade-up sm:mt-10 sm:rounded-3xl sm:p-6",
        )}
      >
        <div className="flex items-center justify-between">
          <p className="eyebrow">Search Maharaja Cycle Stores</p>
          <button
            className="rounded-full p-2 hover:bg-ink/[0.06]"
            onClick={() => setSearch(false)}
            aria-label="Close search"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={submit} className="mt-3">
          <div className="flex items-center gap-3 rounded-2xl border border-ink/15 bg-white px-4">
            <Search className="h-5 w-5 text-ink-400" />
            <input
              ref={inputRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by bicycle, brand or terrain…"
              className="h-14 w-full bg-transparent text-base outline-none placeholder:text-ink-300"
              aria-label="Search bicycles"
            />
            {query ? (
              <button type="button" onClick={() => setQuery("")} className="text-xs text-ink-400 hover:text-ink">
                Clear
              </button>
            ) : null}
          </div>
        </form>

        {debounced.length >= 2 ? (
          <div className="mt-4">
            {isFetching ? (
              <p className="py-6 text-center text-sm text-ink-400">Searching…</p>
            ) : suggestions.length ? (
              <ul className="divide-y divide-ink/5">
                {suggestions.map((suggestion) => (
                  <li key={suggestion.slug}>
                    <Link
                      href={`/products/${suggestion.slug}`}
                      onClick={() => setSearch(false)}
                      className="flex items-center gap-4 py-3 transition hover:bg-white/60"
                    >
                      <span className="relative h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-white">
                        {suggestion.image ? (
                          <Image src={suggestion.image} alt="" fill sizes="64px" className="object-cover" />
                        ) : null}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{suggestion.name}</span>
                        <span className="text-xs text-ink-400">{suggestion.category.name}</span>
                      </span>
                      <span className="text-sm font-semibold">{formatINR(suggestion.price)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="py-8 text-center">
                <p className="text-sm font-medium">No bicycles found for “{debounced}”</p>
                <p className="mt-1 text-xs text-ink-400">Try a category, brand or a simpler term.</p>
              </div>
            )}
            <button
              onClick={() => {
                setSearch(false);
                router.push(`/search?q=${encodeURIComponent(debounced)}`);
              }}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-ink py-3 text-sm font-semibold text-paper"
            >
              See all results <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="mt-5">
            <p className="eyebrow mb-2">Popular right now</p>
            <div className="flex flex-wrap gap-2">
              {popular.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSearch(false)}
                  className="chip"
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <div className="mt-6 grid grid-cols-3 gap-2">
              {["mountain", "road", "electric"].map((category) => (
                <Link
                  key={category}
                  href={`/products?category=${category}-bikes`}
                  onClick={() => setSearch(false)}
                  className="group relative aspect-[4/3] overflow-hidden rounded-xl"
                >
                  <Image
                    src={`/images/categories/${category}.jpg`}
                    alt={`${category} bikes`}
                    fill
                    sizes="30vw"
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                  <span className="absolute inset-0 bg-gradient-to-t from-ink/60 to-transparent" />
                  <span className="absolute bottom-2 left-2 text-[11px] font-semibold capitalize text-white">
                    {category}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
