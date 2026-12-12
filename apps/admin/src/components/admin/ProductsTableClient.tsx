"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Plus, Search } from "lucide-react";

export interface AdminProductRow {
  id: string;
  slug: string;
  name: string;
  sourcePage: number;
  status: string;
  warrantyBadge: boolean;
  categoryName: string;
  seriesCode: string | null;
  variantCount: number;
  flaggedCount: number;
  hasDuplicateSku: boolean;
}

export function ProductsTableClient({
  products,
  initialVerifyOnly,
}: {
  products: AdminProductRow[];
  initialVerifyOnly: boolean;
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [verifyOnly, setVerifyOnly] = useState(initialVerifyOnly);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const filtered = products.filter((p) => {
    if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
    if (verifyOnly && p.flaggedCount === 0 && !p.hasDuplicateSku) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        (p.seriesCode ?? "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  function toggleAll() {
    if (selectedIds.length === filtered.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filtered.map((p) => p.id));
    }
  }

  function toggleOne(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function bulkUpdate(status: "PUBLISHED" | "DRAFT") {
    if (selectedIds.length === 0) return;
    setBusy(true);
    try {
      await fetch("/admin/api/admin/products/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: selectedIds, status }),
      });
      setSelectedIds([]);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] font-bold text-navy">
            Product Families ({products.length})
          </h1>
          <p className="text-[13px] text-ink-muted">
            Manage specifications, inline variant grids, images, and verification flags.
          </p>
        </div>
        <Link
          href="/products/new"
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[4px] bg-orange px-4 text-[13px] font-semibold text-navy-950 hover:bg-[#F37D47]"
        >
          <Plus className="h-4 w-4" />
          New Product Family
        </Link>
      </div>

      {/* Filters & Bulk Actions */}
      <div className="flex flex-wrap items-center gap-3 rounded-[4px] border border-rule bg-white p-3.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter families by name, category, or series..."
            className="h-[40px] w-full rounded-[4px] border border-rule-strong bg-white pl-9 pr-3 text-[13px]"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-[40px] rounded-[4px] border border-rule-strong bg-white px-3 text-[13px]"
        >
          <option value="ALL">All Statuses</option>
          <option value="PUBLISHED">Published</option>
          <option value="DRAFT">Draft</option>
        </select>

        <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-[4px] border border-rule-strong bg-canvas px-3 text-[13px] font-medium text-navy">
          <input
            type="checkbox"
            checked={verifyOnly}
            onChange={(e) => setVerifyOnly(e.target.checked)}
            className="h-4 w-4"
          />
          <span>Verification Queue Only</span>
        </label>

        {selectedIds.length > 0 ? (
          <div className="flex items-center gap-2 border-l border-rule pl-3">
            <span className="font-mono text-[12px] text-navy">
              {selectedIds.length} selected
            </span>
            <button
              type="button"
              disabled={busy}
              onClick={() => bulkUpdate("PUBLISHED")}
              className="min-h-[36px] rounded-[4px] bg-navy px-3 text-[12px] font-semibold text-white"
            >
              Bulk Publish
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => bulkUpdate("DRAFT")}
              className="min-h-[36px] rounded-[4px] border border-rule-strong px-3 text-[12px] font-semibold text-ink"
            >
              Set Draft
            </button>
          </div>
        ) : null}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-[4px] border border-rule bg-white">
        <table className="w-full min-w-[820px] border-collapse text-left text-[13px]">
          <thead>
            <tr className="bg-navy text-white">
              <th className="w-10 px-3 py-2.5">
                <input
                  type="checkbox"
                  aria-label="Select all visible products"
                  checked={filtered.length > 0 && selectedIds.length === filtered.length}
                  onChange={toggleAll}
                />
              </th>
              <th className="px-3 py-2.5 font-display text-[12px]">Family Name</th>
              <th className="px-3 py-2.5 font-display text-[12px]">Category</th>
              <th className="px-3 py-2.5 font-display text-[12px]">Series</th>
              <th className="px-3 py-2.5 font-display text-[12px]">Page</th>
              <th className="px-3 py-2.5 font-display text-[12px]">Variants</th>
              <th className="px-3 py-2.5 font-display text-[12px]">Flags</th>
              <th className="px-3 py-2.5 font-display text-[12px]">Status</th>
              <th className="px-3 py-2.5 text-right font-display text-[12px]">Edit</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.id} className="border-b border-rule hover:bg-canvas">
                <td className="px-3 py-2.5">
                  <input
                    type="checkbox"
                    aria-label={`Select ${p.name}`}
                    checked={selectedIds.includes(p.id)}
                    onChange={() => toggleOne(p.id)}
                  />
                </td>
                <td className="px-3 py-2.5">
                  <Link
                    href={`/products/${p.id}`}
                    className="font-semibold text-navy hover:underline"
                  >
                    {p.name}
                  </Link>
                  <p className="font-mono text-[11px] text-ink-muted">{p.slug}</p>
                </td>
                <td className="px-3 py-2.5 text-ink-muted">{p.categoryName}</td>
                <td className="px-3 py-2.5 font-mono text-[12px]">
                  {p.seriesCode || "—"}
                </td>
                <td className="px-3 py-2.5 font-mono tabular-nums-lining">
                  p.{p.sourcePage}
                </td>
                <td className="px-3 py-2.5 font-mono tabular-nums-lining">
                  {p.variantCount}
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex flex-wrap gap-1">
                    {p.flaggedCount > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-[2px] bg-status-warnBg px-2 py-0.5 font-mono text-[11px] font-medium text-status-warnInk">
                        <AlertTriangle className="h-3 w-3" />
                        {p.flaggedCount} verify
                      </span>
                    ) : null}
                    {p.hasDuplicateSku ? (
                      <span className="rounded-[2px] bg-status-dangerBg px-2 py-0.5 font-mono text-[11px] font-medium text-status-dangerInk">
                        Dup SKU
                      </span>
                    ) : null}
                    {p.flaggedCount === 0 && !p.hasDuplicateSku ? (
                      <span className="text-[11px] text-ink-subtle">Clean</span>
                    ) : null}
                  </div>
                </td>
                <td className="px-3 py-2.5">
                  <span
                    className={`rounded-[2px] px-2 py-0.5 font-mono text-[11px] font-semibold ${
                      p.status === "PUBLISHED"
                        ? "bg-status-successBg text-status-successInk"
                        : "bg-canvas-well text-ink-muted"
                    }`}
                  >
                    {p.status}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-right">
                  <Link
                    href={`/products/${p.id}`}
                    className="inline-flex min-h-[34px] items-center rounded-[4px] border border-rule-strong px-3 text-[12px] font-medium text-navy hover:border-navy"
                  >
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
