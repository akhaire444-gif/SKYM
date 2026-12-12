"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Download, FileText } from "lucide-react";
import { useQuoteCart } from "@/components/quote/QuoteContext";
import { WarrantyBadge, PriceOnRequestBadge } from "@/components/ui/primitives";
import { COMPANY_DEFAULTS, VARIANT_TYPE_LABELS } from "@/lib/formatters";
import type { VariantRow } from "./SpecTable";

interface ProductDetailClientProps {
  product: {
    id: string;
    slug: string;
    name: string;
    section: string;
    description: string;
    features: string[];
    applications: string[];
    warrantyBadge: boolean;
    sourcePage: number;
    seriesLabel: string;
    category: { slug: string; name: string };
    images: Array<{ id: string; url: string; alt: string; isPlaceholder: boolean }>;
  };
  variants: VariantRow[];
}

export function ProductDetailClient({ product, variants }: ProductDetailClientProps) {
  const { addItem } = useQuoteCart();
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState(variants[0]?.id ?? "");
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const activeImage = product.images[activeImageIdx] ?? product.images[0];
  const selectedVariant =
    variants.find((v) => v.id === selectedVariantId) ?? variants[0];

  const loads = variants
    .map((v) => v.loadKg)
    .filter((x): x is number => typeof x === "number" && x > 0);
  const minLoad = loads.length ? Math.min(...loads) : null;
  const maxLoad = loads.length ? Math.max(...loads) : null;

  function handleAddToQuote() {
    if (!selectedVariant) return;
    addItem({
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      variantId: selectedVariant.id,
      sku:
        selectedVariant.printedCode ||
        (selectedVariant.codeIsGenerated ? "Code on request" : selectedVariant.sku),
      printedCode: selectedVariant.printedCode,
      typeLabel: VARIANT_TYPE_LABELS[selectedVariant.type] ?? selectedVariant.type,
      loadKg: selectedVariant.loadKg,
      wheelDiameterMm: selectedVariant.wheelDiameterMm,
      imageUrl: product.images[0]?.url ?? null,
      qty: Math.max(1, qty),
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Left: Image Gallery */}
      <div className="min-w-0 lg:col-span-5">
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[4px] border border-rule bg-white">
          {activeImage ? (
            <Image
              src={activeImage.url}
              alt={activeImage.alt}
              fill
              sizes="(max-width: 1024px) 100vw, 42vw"
              className="object-contain p-4"
              priority
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-canvas-well text-[13px] text-ink-muted">
              Photo to be supplied
            </div>
          )}
          {activeImage?.isPlaceholder ? (
            <span className="absolute bottom-3 left-3 rounded-[2px] border border-rule bg-canvas px-2.5 py-1 text-[12px] font-medium text-ink-muted">
              Photo to be supplied
            </span>
          ) : null}
        </div>

        {product.images.length > 1 ? (
          <div className="mt-3 grid grid-cols-4 gap-2.5 sm:grid-cols-5">
            {product.images.map((im, idx) => (
              <button
                key={im.id}
                type="button"
                onClick={() => setActiveImageIdx(idx)}
                className={`relative aspect-square overflow-hidden rounded-[4px] border bg-white transition-colors ${
                  idx === activeImageIdx
                    ? "border-navy ring-1 ring-navy"
                    : "border-rule hover:border-navy/50"
                }`}
                aria-label={`View image ${idx + 1}: ${im.alt}`}
              >
                <Image
                  src={im.url}
                  alt={im.alt}
                  fill
                  sizes="96px"
                  className="object-contain p-1.5"
                />
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {/* Right: Summary & Variant Picker */}
      <div className="min-w-0 lg:col-span-7">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-[2px] bg-navy px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white">
            {product.seriesLabel}
          </span>
          <span className="rounded-[2px] border border-rule bg-canvas-well px-2.5 py-0.5 font-mono text-[11px] text-ink-muted">
            Catalogue p. {product.sourcePage}
          </span>
          {product.warrantyBadge ? <WarrantyBadge /> : null}
        </div>

        <h1 className="mt-3 font-display text-[26px] font-bold leading-tight text-navy sm:text-[30px]">
          {product.name}
        </h1>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <PriceOnRequestBadge />
          {minLoad !== null && maxLoad !== null ? (
            <span className="font-mono text-[13px] font-medium text-ink tabular-nums-lining">
              Load range: {minLoad === maxLoad ? `${minLoad} kg` : `${minLoad}–${maxLoad} kg`}
            </span>
          ) : null}
        </div>

        <p className="mt-4 max-w-[70ch] text-[14px] leading-relaxed text-ink-muted">
          {product.description}
        </p>

        {product.section === "PU_COMPONENTS" ? (
          <div className="mt-4 rounded-[4px] border border-navy/20 bg-[#E8F0FE]/60 px-3.5 py-2.5 text-[13px] text-navy">
            <strong>Note:</strong> {COMPANY_DEFAULTS.puDisclaimer}
          </div>
        ) : null}

        {/* Features & Applications */}
        <div className="mt-6 grid gap-5 border-t border-rule pt-5 sm:grid-cols-2">
          <div>
            <h2 className="font-display text-[13px] font-semibold uppercase tracking-wider text-navy">
              Key Features
            </h2>
            <ul className="mt-2 space-y-1.5 text-[13px] text-ink">
              {product.features.map((feat) => (
                <li key={feat} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-orange" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-display text-[13px] font-semibold uppercase tracking-wider text-navy">
              Typical Applications
            </h2>
            <ul className="mt-2 space-y-1.5 text-[13px] text-ink">
              {product.applications.map((app) => (
                <li key={app} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-navy" />
                  <span>{app}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Variant Picker + Add to Quote Box */}
        <div className="mt-6 rounded-[4px] border border-rule bg-white p-4">
          <div className="grid gap-3 sm:grid-cols-12">
            <div className="sm:col-span-8">
              <label
                htmlFor="variant-picker"
                className="block text-[12px] font-semibold text-navy"
              >
                Select Configuration / Model Code
              </label>
              <select
                id="variant-picker"
                value={selectedVariant?.id ?? ""}
                onChange={(e) => setSelectedVariantId(e.target.value)}
                className="mt-1.5 h-[44px] w-full rounded-[4px] border border-rule-strong bg-white px-3 font-mono text-[13px] text-ink"
              >
                {variants.map((v) => {
                  const code =
                    v.printedCode || (v.codeIsGenerated ? "Code on request" : v.sku);
                  const diaPart = v.wheelDiameterMm ? `${v.wheelDiameterMm} mm` : "";
                  const loadPart = v.loadKg ? `${v.loadKg} kg` : "";
                  const parts = [
                    code,
                    VARIANT_TYPE_LABELS[v.type] ?? v.type,
                    diaPart,
                    loadPart,
                  ].filter(Boolean);
                  return (
                    <option key={v.id} value={v.id}>
                      {parts.join(" · ")}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="sm:col-span-4">
              <label
                htmlFor="detail-qty"
                className="block text-[12px] font-semibold text-navy"
              >
                Quantity
              </label>
              <input
                id="detail-qty"
                type="number"
                min={1}
                max={99999}
                value={qty}
                onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
                className="mt-1.5 h-[44px] w-full rounded-[4px] border border-rule-strong bg-white px-3 font-mono text-[14px] text-ink tabular-nums-lining"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleAddToQuote}
              className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[4px] px-5 text-[14px] font-semibold transition-colors sm:flex-initial ${
                added
                  ? "bg-status-successInk text-white"
                  : "bg-orange text-navy-950 hover:bg-[#F37D47] active:bg-[#E05E22]"
              }`}
            >
              {added ? (
                <>
                  <Check className="h-4 w-4" strokeWidth={2} />
                  Added to Quote List
                </>
              ) : (
                <>Add to Quote</>
              )}
            </button>

            <a
              href={`/api/v1/public/products/${product.slug}/spec-pdf`}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[4px] border border-rule-strong bg-white px-4 text-[13px] font-medium text-navy hover:border-navy hover:bg-canvas-well"
            >
              <Download className="h-4 w-4" strokeWidth={1.75} />
              Download Spec Sheet PDF
            </a>

            {product.section === "PU_COMPONENTS" ? (
              <Link
                href="/custom-development"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[4px] border border-navy bg-navy px-4 text-[13px] font-medium text-white hover:bg-navy-800"
              >
                <FileText className="h-4 w-4" strokeWidth={1.75} />
                Submit Drawing / Sample
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
