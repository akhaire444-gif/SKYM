"use client";

import React, { useState } from "react";
import { Check, Info, Plus } from "lucide-react";
import { useQuoteCart } from "@/components/quote/QuoteContext";
import { VARIANT_TYPE_LABELS } from "@/lib/formatters";

export interface SpecColumnRow {
  id: string;
  key: string;
  label: string;
  unit: string;
  order: number;
}

export interface VariantRow {
  id: string;
  sku: string;
  printedCode: string | null;
  codeIsGenerated: boolean;
  type: string;
  wheelMaterial: string;
  wheelDiameterMm: number | null;
  loadKg: number | null;
  specs: Record<string, unknown>;
  rawSpecs: Record<string, unknown>;
  needsVerification: boolean;
  verificationNote: string | null;
}

interface SpecTableProps {
  productId: string;
  productSlug: string;
  productName: string;
  imageUrl?: string | null;
  columns: SpecColumnRow[];
  variants: VariantRow[];
}

export function SpecTable({
  productId,
  productSlug,
  productName,
  imageUrl,
  columns,
  variants,
}: SpecTableProps) {
  const { addItem } = useQuoteCart();
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [addedId, setAddedId] = useState<string | null>(null);

  const unitsPresent = Array.from(
    new Set(columns.map((c) => c.unit.trim()).filter(Boolean))
  );

  function getQty(variantId: string) {
    return quantities[variantId] ?? 1;
  }

  function handleAdd(variant: VariantRow) {
    const qty = Math.max(1, getQty(variant.id));
    addItem({
      productId,
      productSlug,
      productName,
      variantId: variant.id,
      sku: variant.printedCode || (variant.codeIsGenerated ? "Code on request" : variant.sku),
      printedCode: variant.printedCode,
      typeLabel: VARIANT_TYPE_LABELS[variant.type] ?? variant.type,
      loadKg: variant.loadKg,
      wheelDiameterMm: variant.wheelDiameterMm,
      imageUrl: imageUrl ?? null,
      qty,
    });
    setAddedId(variant.id);
    setTimeout(() => {
      setAddedId((curr) => (curr === variant.id ? null : curr));
    }, 1400);
  }

  return (
    <section aria-labelledby="spec-table-heading" className="max-w-full overflow-x-clip border border-rule bg-white rounded-[4px]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule bg-canvas-well px-4 py-3">
        <div>
          <h2 id="spec-table-heading" className="font-display text-[17px] font-bold text-navy">
            Technical Specifications &amp; Variant Matrix
          </h2>
          <p className="text-[12px] text-ink-muted">
            {variants.length} {variants.length === 1 ? "variant" : "variants"} · Select quantity on any row to add directly to your Request-for-Quote list.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-navy">
          <span className="rounded-[2px] border border-rule-strong bg-white px-2.5 py-1">
            Unit Legend:{" "}
            {unitsPresent.length > 0 ? unitsPresent.join(" · ") : "Application-specific"}
          </span>
          <span className="rounded-[2px] border border-rule-strong bg-white px-2.5 py-1">
            Price: On request
          </span>
        </div>
      </div>

      <div className="w-full max-w-full overflow-x-auto" style={{ contain: "layout" }}>
        <table className="w-full min-w-[720px] border-collapse text-left text-[13px]">
          <thead className="sticky top-0 z-10 bg-navy text-white">
            <tr>
              {columns.map((col, idx) => (
                <th
                  key={col.id}
                  scope="col"
                  className={`border-b border-navy-800 px-2.5 py-2.5 align-bottom font-display text-[12px] font-semibold leading-tight tracking-wide ${
                    idx === 0 ? "sticky left-0 z-20 whitespace-nowrap bg-navy" : ""
                  }`}
                >
                  <span>{col.label}</span>
                  {col.unit ? (
                    <span className="ml-1 font-mono text-[11px] font-normal text-white/75">
                      ({col.unit})
                    </span>
                  ) : null}
                </th>
              ))}
              <th
                scope="col"
                className="whitespace-nowrap border-b border-navy-800 px-3 py-2.5 text-right font-display text-[12px] font-semibold"
              >
                Quote Action
              </th>
            </tr>
          </thead>
          <tbody>
            {variants.map((variant) => {
              const isAdded = addedId === variant.id;
              return (
                <tr
                  key={variant.id}
                  className="border-b border-rule bg-white transition-colors hover:bg-canvas"
                >
                  {columns.map((col, idx) => {
                    const rawVal = variant.specs?.[col.key];
                    let displayVal =
                      rawVal !== undefined && rawVal !== null && String(rawVal).trim() !== ""
                        ? String(rawVal)
                        : "—";

                    if (col.key === "type" && rawVal && typeof rawVal === "string") {
                      displayVal = VARIANT_TYPE_LABELS[rawVal] ?? rawVal;
                    }
                    if (col.key === "modelCode" && variant.codeIsGenerated && !variant.printedCode) {
                      displayVal = displayVal === "—" ? "On request" : displayVal;
                    }

                    const isLoadPrintedNote =
                      col.key === "loadCapacity" && Boolean(variant.specs?.loadAsPrinted);

                    const isNumericCol =
                      col.unit === "mm" ||
                      col.unit === "kg" ||
                      col.key === "modelCode" ||
                      col.key === "loadCapacity";

                    return (
                      <td
                        key={col.id}
                        className={`whitespace-nowrap px-3 py-2.5 align-middle ${
                          idx === 0
                            ? "sticky left-0 z-10 border-r border-rule bg-white font-mono font-semibold text-navy"
                            : ""
                        } ${isNumericCol ? "font-mono tabular-nums-lining" : "text-ink"}`}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <span>{displayVal}</span>
                          {isLoadPrintedNote ? (
                            <span
                              title="As printed in catalogue"
                              aria-label="As printed in catalogue"
                              className="inline-flex items-center text-ink-muted"
                            >
                              <Info className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </span>
                          ) : null}
                        </span>
                      </td>
                    );
                  })}

                  <td className="whitespace-nowrap px-3 py-2 text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <label htmlFor={`qty-${variant.id}`} className="sr-only">
                        Quantity for {variant.printedCode || variant.sku}
                      </label>
                      <input
                        id={`qty-${variant.id}`}
                        type="number"
                        min={1}
                        max={99999}
                        value={getQty(variant.id)}
                        onChange={(e) =>
                          setQuantities((prev) => ({
                            ...prev,
                            [variant.id]: Math.max(1, Number(e.target.value) || 1),
                          }))
                        }
                        className="h-[44px] w-16 rounded-[4px] border border-rule-strong bg-white px-2 text-center font-mono text-[16px] text-ink tabular-nums-lining sm:h-9 sm:text-[13px]"
                      />
                      <button
                        type="button"
                        onClick={() => handleAdd(variant)}
                        className={`inline-flex min-h-[44px] min-w-[84px] items-center justify-center gap-1 rounded-[4px] px-3 text-[13px] font-semibold transition-colors sm:min-h-[36px] sm:text-[12px] ${
                          isAdded
                            ? "bg-status-successInk text-white"
                            : "bg-orange text-navy-950 hover:bg-[#F37D47]"
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check className="h-3.5 w-3.5" strokeWidth={2} />
                            Added
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                            Add
                          </>
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="border-t border-rule bg-canvas px-4 py-2 text-[11px] text-ink-muted sm:hidden">
        Swipe table horizontally to view all dimensional columns.
      </div>
    </section>
  );
}
