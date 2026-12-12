"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";

export function CategoriesSeriesClient({
  categories,
  seriesList,
}: {
  categories: Array<{ id: string; slug: string; name: string; description: string; order: number; productCount: number }>;
  seriesList: Array<{ id: string; code: string; name: string; productCount: number }>;
}) {
  const router = useRouter();
  const [catName, setCatName] = useState("");
  const [catSlug, setCatSlug] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [catOrder, setCatOrder] = useState(categories.length + 1);
  const [seriesCode, setSeriesCode] = useState("");
  const [seriesName, setSeriesName] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/admin/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: catName,
        slug: catSlug,
        description: catDesc,
        order: Number(catOrder) || 0,
      }),
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error || "Failed to save category");
      return;
    }
    setCatName("");
    setCatSlug("");
    setCatDesc("");
    router.refresh();
  }

  async function handleAddSeries(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/admin/api/admin/series", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: seriesCode, name: seriesName }),
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error || "Failed to save series");
      return;
    }
    setSeriesCode("");
    setSeriesName("");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-rule pb-4">
        <h1 className="font-display text-[26px] font-bold text-navy">
          Categories &amp; Series
        </h1>
        <p className="mt-1 text-[13px] text-ink-muted">
          Taxonomy derived from the SKYM catalogue headings and series codes.
        </p>
      </div>

      {error ? (
        <div className="rounded-[4px] border border-status-dangerInk/30 bg-status-dangerBg px-4 py-2 text-[13px] text-status-dangerInk">
          {error}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="overflow-x-auto rounded-[4px] border border-rule bg-white">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="bg-navy text-white">
                  <th className="px-3 py-2.5">Order</th>
                  <th className="px-3 py-2.5">Category Name</th>
                  <th className="px-3 py-2.5">Slug</th>
                  <th className="px-3 py-2.5 text-right">Families</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c.id} className="border-b border-rule">
                    <td className="px-3 py-2.5 font-mono">{c.order}</td>
                    <td className="px-3 py-2.5 font-semibold text-navy">{c.name}</td>
                    <td className="px-3 py-2.5 font-mono text-[12px] text-ink-muted">{c.slug}</td>
                    <td className="px-3 py-2.5 text-right font-mono">{c.productCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <form onSubmit={handleAddCategory} className="rounded-[4px] border border-rule bg-white p-4 space-y-3">
            <h2 className="font-display text-[15px] font-bold text-navy">Add Category</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Name"
                className="h-10 rounded-[4px] border border-rule-strong px-3 text-[13px]"
              />
              <input
                required
                value={catSlug}
                onChange={(e) => setCatSlug(e.target.value)}
                placeholder="slug-kebab-case"
                className="h-10 rounded-[4px] border border-rule-strong px-3 font-mono text-[12px]"
              />
              <input
                type="number"
                value={catOrder}
                onChange={(e) => setCatOrder(Number(e.target.value) || 0)}
                placeholder="Order"
                className="h-10 rounded-[4px] border border-rule-strong px-3 font-mono text-[13px]"
              />
            </div>
            <input
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Description"
              className="h-10 w-full rounded-[4px] border border-rule-strong px-3 text-[13px]"
            />
            <button
              type="submit"
              className="min-h-[40px] rounded-[4px] bg-navy px-4 text-[13px] font-semibold text-white"
            >
              Add Category
            </button>
          </form>
        </div>

        <div className="space-y-4 lg:col-span-5">
          <div className="overflow-x-auto rounded-[4px] border border-rule bg-white">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="bg-navy text-white">
                  <th className="px-3 py-2.5">Code</th>
                  <th className="px-3 py-2.5">Series Name</th>
                  <th className="px-3 py-2.5 text-right">Families</th>
                </tr>
              </thead>
              <tbody>
                {seriesList.map((s) => (
                  <tr key={s.id} className="border-b border-rule">
                    <td className="px-3 py-2.5 font-mono font-bold text-navy">{s.code}</td>
                    <td className="px-3 py-2.5">{s.name}</td>
                    <td className="px-3 py-2.5 text-right font-mono">{s.productCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <form onSubmit={handleAddSeries} className="rounded-[4px] border border-rule bg-white p-4 space-y-3">
            <h2 className="font-display text-[15px] font-bold text-navy">Add / Update Series</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                value={seriesCode}
                onChange={(e) => setSeriesCode(e.target.value)}
                placeholder="Code (e.g. FY)"
                className="h-10 rounded-[4px] border border-rule-strong px-3 font-mono text-[13px]"
              />
              <input
                required
                value={seriesName}
                onChange={(e) => setSeriesName(e.target.value)}
                placeholder="Name (e.g. FY Series)"
                className="h-10 rounded-[4px] border border-rule-strong px-3 text-[13px]"
              />
            </div>
            <button
              type="submit"
              className="min-h-[40px] rounded-[4px] bg-navy px-4 text-[13px] font-semibold text-white"
            >
              Save Series
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
