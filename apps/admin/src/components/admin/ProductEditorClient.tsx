"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowUp,
  ArrowDown,
  Plus,
  Trash2,
  Upload,
  Save,
} from "lucide-react";

export interface EditorSpecCol {
  key: string;
  label: string;
  unit: string;
  order: number;
}

export interface EditorImage {
  url: string;
  alt: string;
  order: number;
  isPlaceholder: boolean;
}

export interface EditorVariant {
  id?: string;
  sku: string;
  printedCode: string | null;
  codeIsGenerated: boolean;
  type: "SWIVEL" | "FIXED" | "BRAKE" | "THREAD_SWIVEL" | "THREAD_BRAKE" | "STEM" | "WHEEL" | "OTHER";
  wheelMaterial: string;
  wheelDiameterMm: number | null;
  loadKg: number | null;
  needsVerification: boolean;
  verificationNote: string | null;
  specs: Record<string, unknown>;
  rawSpecs: Record<string, unknown>;
}

export interface EditorProductInput {
  id?: string;
  name: string;
  slug: string;
  categoryId: string;
  seriesId: string | null;
  seriesTags: string[];
  section: "PU_COMPONENTS" | "CASTERS_WHEELS_TROLLEYS";
  description: string;
  features: string[];
  applications: string[];
  warrantyBadge: boolean;
  sourcePage: number;
  status: "DRAFT" | "PUBLISHED";
  seoTitle: string;
  seoDescription: string;
  images: EditorImage[];
  specColumns: EditorSpecCol[];
  variants: EditorVariant[];
}

export function ProductEditorClient({
  initialProduct,
  categories,
  seriesList,
  duplicateWarnings,
}: {
  initialProduct: EditorProductInput;
  categories: Array<{ id: string; name: string }>;
  seriesList: Array<{ id: string; code: string; name: string }>;
  duplicateWarnings: string[];
}) {
  const router = useRouter();
  const [name, setName] = useState(initialProduct.name);
  const [slug, setSlug] = useState(initialProduct.slug);
  const [categoryId, setCategoryId] = useState(initialProduct.categoryId);
  const [seriesId, setSeriesId] = useState(initialProduct.seriesId ?? "");
  const [section, setSection] = useState(initialProduct.section);
  const [sourcePage, setSourcePage] = useState(initialProduct.sourcePage);
  const [status, setStatus] = useState(initialProduct.status);
  const [warrantyBadge, setWarrantyBadge] = useState(initialProduct.warrantyBadge);
  const [description, setDescription] = useState(initialProduct.description);
  const [featuresText, setFeaturesText] = useState(initialProduct.features.join("\n"));
  const [applicationsText, setApplicationsText] = useState(
    initialProduct.applications.join("\n")
  );
  const [seoTitle, setSeoTitle] = useState(initialProduct.seoTitle);
  const [seoDescription, setSeoDescription] = useState(initialProduct.seoDescription);
  const [images, setImages] = useState<EditorImage[]>(initialProduct.images);
  const [specColumns, setSpecColumns] = useState<EditorSpecCol[]>(initialProduct.specColumns);
  const [variants, setVariants] = useState<EditorVariant[]>(initialProduct.variants);

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.set("file", file);
      const res = await fetch("/admin/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Upload failed");
        return;
      }
      setImages((prev) => [
        ...prev,
        {
          url: data.url,
          alt: `${name || "Product"} image ${prev.length + 1}`,
          order: prev.length + 1,
          isPlaceholder: false,
        },
      ]);
    } finally {
      setUploading(false);
    }
  }

  function moveImage(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= images.length) return;
    const copy = [...images];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    setImages(copy.map((im, i) => ({ ...im, order: i + 1 })));
  }

  function addSpecColumn() {
    const num = specColumns.length + 1;
    setSpecColumns((prev) => [
      ...prev,
      { key: `col_${num}`, label: `Column ${num}`, unit: "", order: num },
    ]);
  }

  function addVariantRow() {
    setVariants((prev) => [
      ...prev,
      {
        sku: `NEW-SKU-${prev.length + 1}`,
        printedCode: "",
        codeIsGenerated: false,
        type: "SWIVEL",
        wheelMaterial: "",
        wheelDiameterMm: null,
        loadKg: null,
        needsVerification: false,
        verificationNote: null,
        specs: {},
        rawSpecs: {},
      },
    ]);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedNotice(false);

    const payload = {
      name,
      slug,
      categoryId,
      seriesId: seriesId || null,
      seriesTags: seriesId
        ? [seriesList.find((s) => s.id === seriesId)?.code].filter(Boolean)
        : [],
      section,
      description,
      features: featuresText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      applications: applicationsText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      warrantyBadge,
      sourcePage: Number(sourcePage) || 1,
      status,
      seoTitle: seoTitle || null,
      seoDescription: seoDescription || null,
      images: images.map((im, i) => ({ ...im, order: i + 1 })),
      specColumns: specColumns.map((col, i) => ({ ...col, order: i + 1 })),
      variants: variants.map((v) => ({
        ...v,
        wheelDiameterMm: v.wheelDiameterMm ? Number(v.wheelDiameterMm) : null,
        loadKg: v.loadKg ? Number(v.loadKg) : null,
      })),
    };

    try {
      const isEdit = Boolean(initialProduct.id);
      const res = await fetch(
        isEdit ? `/admin/api/admin/products/${initialProduct.id}` : "/admin/api/admin/products",
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to save product.");
        return;
      }

      if (!isEdit && data.id) {
        router.push(`/products/${data.id}`);
        router.refresh();
      } else {
        setSavedNotice(true);
        router.refresh();
      }
    } catch {
      setError("Network error saving product.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule pb-4">
        <div>
          <p className="text-[12px] text-ink-muted">
            <Link href="/products" className="hover:text-navy">
              Products
            </Link>{" "}
            / {initialProduct.id ? name : "New Family"}
          </p>
          <h1 className="mt-1 font-display text-[24px] font-bold text-navy">
            {initialProduct.id ? "Edit Product Family" : "Create Product Family"}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <select
            aria-label="Publication status"
            value={status}
            onChange={(e) => setStatus(e.target.value as "DRAFT" | "PUBLISHED")}
            className="h-[42px] rounded-[4px] border border-rule-strong bg-white px-3 text-[13px] font-semibold text-navy"
          >
            <option value="PUBLISHED">PUBLISHED</option>
            <option value="DRAFT">DRAFT</option>
          </select>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-[4px] bg-orange px-4 text-[13px] font-semibold text-navy-950 hover:bg-[#F37D47] disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>

      {duplicateWarnings.length > 0 ? (
        <div className="flex items-start gap-2.5 rounded-[4px] border border-status-dangerInk/30 bg-status-dangerBg px-4 py-3 text-[13px] text-status-dangerInk">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <strong>Duplicate SKU / Code Notice:</strong>{" "}
            {duplicateWarnings.join(" · ")}
          </div>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="rounded-[4px] border border-status-dangerInk/30 bg-status-dangerBg px-4 py-3 text-[13px] text-status-dangerInk"
        >
          {error}
        </div>
      ) : null}

      {savedNotice ? (
        <div className="rounded-[4px] border border-status-successInk/30 bg-status-successBg px-4 py-3 text-[13px] text-status-successInk">
          Product family, specification columns, and variant grid saved.
        </div>
      ) : null}

      {/* 1. Family Details */}
      <section className="rounded-[4px] border border-rule bg-white p-5 space-y-4">
        <h2 className="font-display text-[16px] font-bold text-navy">Family Details</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="block text-[12px] font-semibold text-navy">Family Name *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 h-[42px] w-full rounded-[4px] border border-rule-strong px-3 text-[14px]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[12px] font-semibold text-navy">Slug *</label>
            <input
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="mt-1 h-[42px] w-full rounded-[4px] border border-rule-strong px-3 font-mono text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-navy">Category *</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="mt-1 h-[42px] w-full rounded-[4px] border border-rule-strong bg-white px-3 text-[13px]"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-navy">Series</label>
            <select
              value={seriesId}
              onChange={(e) => setSeriesId(e.target.value)}
              className="mt-1 h-[42px] w-full rounded-[4px] border border-rule-strong bg-white px-3 text-[13px]"
            >
              <option value="">None (Custom PU)</option>
              {seriesList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-navy">Section</label>
            <select
              value={section}
              onChange={(e) =>
                setSection(e.target.value as "PU_COMPONENTS" | "CASTERS_WHEELS_TROLLEYS")
              }
              className="mt-1 h-[42px] w-full rounded-[4px] border border-rule-strong bg-white px-3 text-[13px]"
            >
              <option value="CASTERS_WHEELS_TROLLEYS">Casters, Wheels &amp; Trolleys</option>
              <option value="PU_COMPONENTS">PU Components</option>
            </select>
          </div>
          <div className="flex items-end gap-3">
            <div className="w-24">
              <label className="block text-[12px] font-semibold text-navy">Page #</label>
              <input
                type="number"
                min={1}
                value={sourcePage}
                onChange={(e) => setSourcePage(Number(e.target.value) || 1)}
                className="mt-1 h-[42px] w-full rounded-[4px] border border-rule-strong px-3 font-mono text-[13px]"
              />
            </div>
            <label className="flex h-[42px] cursor-pointer items-center gap-2 text-[12px] font-semibold text-navy">
              <input
                type="checkbox"
                checked={warrantyBadge}
                onChange={(e) => setWarrantyBadge(e.target.checked)}
                className="h-4 w-4"
              />
              <span>Warranty Badge</span>
            </label>
          </div>
        </div>

        <div>
          <label className="block text-[12px] font-semibold text-navy">Description *</label>
          <textarea
            rows={2}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-1 w-full rounded-[4px] border border-rule-strong p-3 text-[14px]"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-[12px] font-semibold text-navy">
              Key Features (one per line)
            </label>
            <textarea
              rows={3}
              value={featuresText}
              onChange={(e) => setFeaturesText(e.target.value)}
              className="mt-1 w-full rounded-[4px] border border-rule-strong p-3 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-navy">
              Typical Applications (one per line)
            </label>
            <textarea
              rows={3}
              value={applicationsText}
              onChange={(e) => setApplicationsText(e.target.value)}
              className="mt-1 w-full rounded-[4px] border border-rule-strong p-3 text-[13px]"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-[12px] font-semibold text-navy">SEO Title</label>
            <input
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              className="mt-1 h-[40px] w-full rounded-[4px] border border-rule-strong px-3 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-navy">
              SEO Meta Description
            </label>
            <input
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              className="mt-1 h-[40px] w-full rounded-[4px] border border-rule-strong px-3 text-[13px]"
            />
          </div>
        </div>
      </section>

      {/* 2. Images */}
      <section className="rounded-[4px] border border-rule bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-[16px] font-bold text-navy">Product Images</h2>
          <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-[4px] border border-rule-strong bg-canvas px-3 text-[12px] font-semibold text-navy hover:border-navy">
            <Upload className="h-3.5 w-3.5" />
            <span>{uploading ? "Uploading..." : "Upload Image"}</span>
            <input
              type="file"
              accept=".webp,.png,.jpg,.jpeg,.svg"
              onChange={handleImageUpload}
              className="hidden"
            />
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
          {images.map((im, idx) => (
            <div key={`${im.url}-${idx}`} className="rounded-[4px] border border-rule p-2.5 space-y-2">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[2px] border border-rule bg-white">
                <Image src={im.url} alt={im.alt} fill sizes="200px" className="object-contain p-1" />
              </div>
              <input
                value={im.alt}
                onChange={(e) =>
                  setImages((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, alt: e.target.value } : item))
                  )
                }
                className="h-8 w-full rounded-[2px] border border-rule px-2 text-[11px]"
                placeholder="Alt text"
              />
              <div className="flex items-center justify-between">
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => moveImage(idx, -1)}
                    aria-label="Move image left"
                    className="rounded border border-rule p-1 hover:bg-canvas-well"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveImage(idx, 1)}
                    aria-label="Move image right"
                    className="rounded border border-rule p-1 hover:bg-canvas-well"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                  aria-label="Remove image"
                  className="rounded border border-rule p-1 text-status-dangerInk hover:bg-status-dangerBg"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Spec Columns */}
      <section className="rounded-[4px] border border-rule bg-white p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[16px] font-bold text-navy">
            Specification Columns
          </h2>
          <button
            type="button"
            onClick={addSpecColumn}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-[4px] border border-rule-strong px-3 text-[12px] font-semibold text-navy"
          >
            <Plus className="h-3.5 w-3.5" /> Add Column
          </button>
        </div>

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {specColumns.map((col, idx) => (
            <div key={idx} className="flex items-center gap-1.5 rounded-[4px] border border-rule bg-canvas p-2">
              <input
                value={col.key}
                onChange={(e) =>
                  setSpecColumns((prev) =>
                    prev.map((c, i) => (i === idx ? { ...c, key: e.target.value } : c))
                  )
                }
                placeholder="key"
                className="h-8 w-24 rounded border border-rule-strong bg-white px-2 font-mono text-[11px]"
              />
              <input
                value={col.label}
                onChange={(e) =>
                  setSpecColumns((prev) =>
                    prev.map((c, i) => (i === idx ? { ...c, label: e.target.value } : c))
                  )
                }
                placeholder="Label"
                className="h-8 flex-1 rounded border border-rule-strong bg-white px-2 text-[12px]"
              />
              <input
                value={col.unit}
                onChange={(e) =>
                  setSpecColumns((prev) =>
                    prev.map((c, i) => (i === idx ? { ...c, unit: e.target.value } : c))
                  )
                }
                placeholder="unit"
                className="h-8 w-14 rounded border border-rule-strong bg-white px-2 font-mono text-[11px]"
              />
              {specColumns.length > 1 ? (
                <button
                  type="button"
                  onClick={() => setSpecColumns((prev) => prev.filter((_, i) => i !== idx))}
                  className="p-1 text-ink-muted hover:text-status-dangerInk"
                  aria-label="Remove column"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          ))}
        </div>
      </section>

      {/* 4. Inline Variant Grid Editor */}
      <section className="rounded-[4px] border border-rule bg-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-[16px] font-bold text-navy">
              Inline Variant Grid Editor ({variants.length})
            </h2>
            <p className="text-[12px] text-ink-muted">
              Edit model codes, load ratings (kg), wheel diameters (mm), dynamic spec cells, and verification flags.
            </p>
          </div>
          <button
            type="button"
            onClick={addVariantRow}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-[4px] bg-navy px-3 text-[12px] font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" /> Add Variant Row
          </button>
        </div>

        <div className="overflow-x-auto border border-rule rounded-[4px]">
          <table className="w-full min-w-[960px] border-collapse text-left text-[12px]">
            <thead>
              <tr className="bg-navy text-white">
                <th className="px-2 py-2">Internal SKU</th>
                <th className="px-2 py-2">Printed Code</th>
                <th className="px-2 py-2">Type</th>
                <th className="px-2 py-2">Dia (mm)</th>
                <th className="px-2 py-2">Load (kg)</th>
                <th className="px-2 py-2">Material</th>
                {specColumns
                  .filter((c) => !["modelCode", "type"].includes(c.key))
                  .map((col) => (
                    <th key={col.key} className="px-2 py-2">
                      {col.label}
                    </th>
                  ))}
                <th className="px-2 py-2">Verify</th>
                <th className="px-2 py-2">Del</th>
              </tr>
            </thead>
            <tbody>
              {variants.map((v, rowIdx) => (
                <tr key={v.id ?? `new-${rowIdx}`} className="border-b border-rule">
                  <td className="p-1.5">
                    <input
                      value={v.sku}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((row, i) =>
                            i === rowIdx ? { ...row, sku: e.target.value } : row
                          )
                        )
                      }
                      className="h-8 w-28 rounded border border-rule-strong px-2 font-mono text-[11px]"
                    />
                  </td>
                  <td className="p-1.5">
                    <input
                      value={v.printedCode ?? ""}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((row, i) =>
                            i === rowIdx
                              ? { ...row, printedCode: e.target.value || null }
                              : row
                          )
                        )
                      }
                      className="h-8 w-24 rounded border border-rule-strong px-2 font-mono text-[11px]"
                    />
                  </td>
                  <td className="p-1.5">
                    <select
                      value={v.type}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((row, i) =>
                            i === rowIdx
                              ? {
                                  ...row,
                                  type: e.target.value as EditorVariant["type"],
                                  specs: { ...row.specs, type: e.target.value },
                                }
                              : row
                          )
                        )
                      }
                      className="h-8 rounded border border-rule-strong bg-white px-1.5 text-[11px]"
                    >
                      <option value="SWIVEL">SWIVEL</option>
                      <option value="FIXED">FIXED</option>
                      <option value="BRAKE">BRAKE</option>
                      <option value="THREAD_SWIVEL">THREAD_SWIVEL</option>
                      <option value="THREAD_BRAKE">THREAD_BRAKE</option>
                      <option value="STEM">STEM</option>
                      <option value="WHEEL">WHEEL</option>
                      <option value="OTHER">OTHER</option>
                    </select>
                  </td>
                  <td className="p-1.5">
                    <input
                      type="number"
                      value={v.wheelDiameterMm ?? ""}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((row, i) =>
                            i === rowIdx
                              ? {
                                  ...row,
                                  wheelDiameterMm: e.target.value ? Number(e.target.value) : null,
                                }
                              : row
                          )
                        )
                      }
                      className="h-8 w-16 rounded border border-rule-strong px-1.5 font-mono text-[11px]"
                    />
                  </td>
                  <td className="p-1.5">
                    <input
                      type="number"
                      value={v.loadKg ?? ""}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((row, i) =>
                            i === rowIdx
                              ? {
                                  ...row,
                                  loadKg: e.target.value ? Number(e.target.value) : null,
                                }
                              : row
                          )
                        )
                      }
                      className="h-8 w-16 rounded border border-rule-strong px-1.5 font-mono text-[11px]"
                    />
                  </td>
                  <td className="p-1.5">
                    <input
                      value={v.wheelMaterial}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((row, i) =>
                            i === rowIdx ? { ...row, wheelMaterial: e.target.value } : row
                          )
                        )
                      }
                      className="h-8 w-28 rounded border border-rule-strong px-2 text-[11px]"
                    />
                  </td>
                  {specColumns
                    .filter((c) => !["modelCode", "type"].includes(c.key))
                    .map((col) => (
                      <td key={col.key} className="p-1.5">
                        <input
                          value={String(v.specs?.[col.key] ?? "")}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((row, i) =>
                                i === rowIdx
                                  ? {
                                      ...row,
                                      specs: { ...row.specs, [col.key]: e.target.value },
                                    }
                                  : row
                              )
                            )
                          }
                          className="h-8 w-24 rounded border border-rule-strong px-2 font-mono text-[11px]"
                        />
                      </td>
                    ))}
                  <td className="p-1.5">
                    <label className="inline-flex items-center gap-1" title={v.verificationNote ?? ""}>
                      <input
                        type="checkbox"
                        checked={v.needsVerification}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((row, i) =>
                              i === rowIdx
                                ? { ...row, needsVerification: e.target.checked }
                                : row
                            )
                          )
                        }
                      />
                    </label>
                  </td>
                  <td className="p-1.5">
                    {variants.length > 1 ? (
                      <button
                        type="button"
                        onClick={() =>
                          setVariants((prev) => prev.filter((_, i) => i !== rowIdx))
                        }
                        className="p-1 text-status-dangerInk"
                        aria-label="Delete variant row"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </form>
  );
}
