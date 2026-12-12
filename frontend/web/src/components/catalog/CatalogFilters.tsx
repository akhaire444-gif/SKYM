"use client";

import React, { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Filter, Search, X } from "lucide-react";
import { VARIANT_TYPE_LABELS } from "@/lib/formatters";

export interface CatalogFilterValues {
  q?: string;
  category?: string;
  series?: string;
  type?: string;
  diameter?: string;
  material?: string;
  loadMin?: string;
  loadMax?: string;
  sort?: string;
}

interface CatalogFiltersProps {
  categories: Array<{ slug: string; name: string; count: number }>;
  seriesList: Array<{ code: string; name: string; productCount: number }>;
  diameters: number[];
  materials: string[];
  types: string[];
  totalResults: number;
  lockCategorySlug?: string;
  initialFilters?: CatalogFilterValues;
}

export function CatalogFilters({
  categories,
  seriesList,
  diameters,
  materials,
  types,
  totalResults,
  lockCategorySlug,
  initialFilters = {},
}: CatalogFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [searchInput, setSearchInput] = useState(initialFilters.q ?? "");
  const [drawerOpen, setDrawerOpen] = useState(false);

  const activeCategory = lockCategorySlug ?? initialFilters.category ?? "";
  const activeSeries = initialFilters.series ?? "";
  const activeType = initialFilters.type ?? "";
  const activeDiameter = initialFilters.diameter ?? "";
  const activeMaterial = initialFilters.material ?? "";
  const activeLoadMin = initialFilters.loadMin ?? "";
  const activeLoadMax = initialFilters.loadMax ?? "";
  const activeSort = initialFilters.sort ?? "featured";

  function updateQuery(updates: Record<string, string | null>) {
    const params = new URLSearchParams();
    const current: Record<string, string | undefined> = {
      q: initialFilters.q,
      category: lockCategorySlug ? undefined : initialFilters.category,
      series: initialFilters.series,
      type: initialFilters.type,
      diameter: initialFilters.diameter,
      material: initialFilters.material,
      loadMin: initialFilters.loadMin,
      loadMax: initialFilters.loadMax,
      sort: initialFilters.sort && initialFilters.sort !== "featured" ? initialFilters.sort : undefined,
    };
    for (const [k, v] of Object.entries(current)) {
      if (v && v.trim() !== "") params.set(k, v.trim());
    }
    for (const [k, v] of Object.entries(updates)) {
      if (v === null || v.trim() === "") {
        params.delete(k);
      } else {
        params.set(k, v.trim());
      }
    }
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    updateQuery({ q: searchInput });
  }

  function clearAll() {
    setSearchInput("");
    router.push(pathname);
  }

  const hasActiveFilters = Boolean(
    initialFilters.q ||
      (!lockCategorySlug && activeCategory) ||
      activeSeries ||
      activeType ||
      activeDiameter ||
      activeMaterial ||
      activeLoadMin ||
      activeLoadMax
  );

  return (
    <div className="space-y-4">
      {/* Search + Sort Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              strokeWidth={1.75}
            />
            <label htmlFor="catalog-search" className="sr-only">
              Search by product name or model code
            </label>
            <input
              id="catalog-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by product name or model code (e.g. LY-1314, 29100G, PU)..."
              className="h-[44px] w-full rounded-[4px] border border-rule-strong bg-white pl-9 pr-3 text-[16px] text-ink placeholder:text-ink-muted sm:text-[14px]"
            />
          </div>
          <button
            type="submit"
            className="min-h-[44px] rounded-[4px] bg-navy px-4 text-[13px] font-semibold text-white hover:bg-navy-800"
          >
            Search
          </button>
        </form>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDrawerOpen((v) => !v)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[4px] border border-rule-strong bg-white px-3.5 text-[13px] font-medium text-navy lg:hidden"
            aria-expanded={drawerOpen}
          >
            <Filter className="h-4 w-4" />
            Filters
          </button>

          <label htmlFor="catalog-sort" className="sr-only">
            Sort products
          </label>
          <select
            id="catalog-sort"
            value={activeSort}
            onChange={(e) => updateQuery({ sort: e.target.value === "featured" ? null : e.target.value })}
            className="h-[44px] rounded-[4px] border border-rule-strong bg-white px-3 text-[13px] text-ink"
          >
            <option value="featured">Sort: Catalogue Order</option>
            <option value="load_desc">Sort: Load Capacity (High to Low)</option>
            <option value="load_asc">Sort: Load Capacity (Low to High)</option>
            <option value="name_asc">Sort: Name (A–Z)</option>
          </select>
        </div>
      </div>

      {/* Category Chips (when not locked to a category route) */}
      {!lockCategorySlug ? (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by category">
          <button
            type="button"
            onClick={() => updateQuery({ category: null })}
            className={`min-h-[38px] rounded-[4px] border px-3 py-1 text-[12px] font-medium transition-colors ${
              !activeCategory
                ? "border-navy bg-navy text-white"
                : "border-rule bg-white text-ink hover:border-navy/50"
            }`}
          >
            All Categories
          </button>
          {categories.map((c) => {
            const active = activeCategory === c.slug;
            return (
              <button
                key={c.slug}
                type="button"
                onClick={() => updateQuery({ category: active ? null : c.slug })}
                className={`min-h-[38px] rounded-[4px] border px-3 py-1 text-[12px] font-medium transition-colors ${
                  active
                    ? "border-navy bg-navy text-white"
                    : "border-rule bg-white text-ink hover:border-navy/50"
                }`}
              >
                <span>{c.name}</span>
                <span className="ml-1.5 font-mono text-[11px] opacity-75">({c.count})</span>
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Technical Filters Row (desktop visible, mobile toggleable) */}
      <div
        className={`${
          drawerOpen ? "block" : "hidden"
        } rounded-[4px] border border-rule bg-white p-3.5 lg:block`}
      >
        <div className="flex flex-wrap items-center gap-3">
          {/* Series Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by series">
            <span className="mr-1 font-mono text-[11px] font-semibold uppercase text-ink-muted">
              Series:
            </span>
            {seriesList.map((s) => {
              const active = activeSeries === s.code;
              return (
                <button
                  key={s.code}
                  type="button"
                  onClick={() => updateQuery({ series: active ? null : s.code })}
                  className={`min-h-[36px] rounded-[4px] border px-2.5 font-mono text-[12px] font-medium transition-colors ${
                    active
                      ? "border-navy bg-navy text-white"
                      : "border-rule bg-canvas text-ink hover:border-navy"
                  }`}
                >
                  {s.code} ({s.productCount})
                </button>
              );
            })}
          </div>

          <div className="h-5 w-px bg-rule hidden md:block" />

          {/* Mounting Type */}
          <div>
            <label htmlFor="filter-type" className="sr-only">
              Mounting Type
            </label>
            <select
              id="filter-type"
              value={activeType}
              onChange={(e) => updateQuery({ type: e.target.value || null })}
              className="h-[36px] rounded-[4px] border border-rule-strong bg-white px-2.5 text-[12px] text-ink"
            >
              <option value="">Type: All</option>
              {types.map((t) => (
                <option key={t} value={t}>
                  {VARIANT_TYPE_LABELS[t] ?? t}
                </option>
              ))}
            </select>
          </div>

          {/* Wheel Diameter */}
          <div>
            <label htmlFor="filter-dia" className="sr-only">
              Wheel Diameter
            </label>
            <select
              id="filter-dia"
              value={activeDiameter}
              onChange={(e) => updateQuery({ diameter: e.target.value || null })}
              className="h-[36px] rounded-[4px] border border-rule-strong bg-white px-2.5 font-mono text-[12px] text-ink"
            >
              <option value="">Wheel Dia: All</option>
              {diameters.map((d) => (
                <option key={d} value={String(d)}>
                  {d} mm
                </option>
              ))}
            </select>
          </div>

          {/* Wheel Material */}
          <div>
            <label htmlFor="filter-material" className="sr-only">
              Wheel Material
            </label>
            <select
              id="filter-material"
              value={activeMaterial}
              onChange={(e) => updateQuery({ material: e.target.value || null })}
              className="h-[36px] rounded-[4px] border border-rule-strong bg-white px-2.5 text-[12px] text-ink"
            >
              <option value="">Material: All</option>
              {materials.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* Load Range */}
          <div className="flex items-center gap-1.5">
            <label htmlFor="filter-load-min" className="text-[12px] text-ink-muted">
              Load (kg):
            </label>
            <input
              id="filter-load-min"
              type="number"
              min={0}
              placeholder="Min"
              defaultValue={activeLoadMin}
              onBlur={(e) => updateQuery({ loadMin: e.target.value || null })}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  updateQuery({ loadMin: (e.target as HTMLInputElement).value || null });
                }
              }}
              className="h-[36px] w-20 rounded-[4px] border border-rule-strong bg-white px-2 font-mono text-[12px] text-ink tabular-nums-lining"
            />
            <span className="text-ink-muted">–</span>
            <label htmlFor="filter-load-max" className="sr-only">
              Max Load kg
            </label>
            <input
              id="filter-load-max"
              type="number"
              min={0}
              placeholder="Max"
              defaultValue={activeLoadMax}
              onBlur={(e) => updateQuery({ loadMax: e.target.value || null })}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  updateQuery({ loadMax: (e.target as HTMLInputElement).value || null });
                }
              }}
              className="h-[36px] w-20 rounded-[4px] border border-rule-strong bg-white px-2 font-mono text-[12px] text-ink tabular-nums-lining"
            />
          </div>

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={clearAll}
              className="ml-auto inline-flex min-h-[36px] items-center gap-1 rounded-[4px] border border-rule px-2.5 text-[12px] font-medium text-ink-muted hover:border-navy hover:text-navy"
            >
              <X className="h-3.5 w-3.5" />
              Reset ({totalResults} shown)
            </button>
          ) : (
            <span className="ml-auto font-mono text-[12px] text-ink-muted">
              {totalResults} {totalResults === 1 ? "family" : "families"}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
