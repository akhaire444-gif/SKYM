"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Trash2, Minus, Plus, Phone } from "lucide-react";
import { useQuoteCart } from "@/components/quote/QuoteContext";
import { EnquiryForm } from "@/components/quote/EnquiryForm";
import { PriceOnRequestBadge } from "@/components/ui/primitives";
import { COMPANY_DEFAULTS } from "@/lib/formatters";

export default function QuotePage() {
  const { items, isHydrated, updateQty, updateNote, removeItem, clearCart } =
    useQuoteCart();

  return (
    <div className="mx-auto max-w-container-max px-4 py-8 sm:px-5">
      <div className="border-b border-rule pb-5">
        <h1 className="font-display text-[28px] font-bold text-navy">
          Request for Quote (RFQ) List
        </h1>
        <p className="mt-1 text-[14px] text-ink-muted">
          Review selected models and quantities. All items are quoted on request with no online checkout.
        </p>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        {/* Left: Selected Items */}
        <div className="lg:col-span-7">
          {!isHydrated ? (
            <div className="rounded-[4px] border border-rule bg-white p-8 text-[14px] text-ink-muted">
              Loading quote list...
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-[4px] border border-rule bg-white p-8">
              <h2 className="font-display text-[18px] font-bold text-navy">
                Your quote list is empty
              </h2>
              <p className="mt-2 text-[14px] text-ink-muted">
                Browse the product catalogue or use the Load Selector to add caster, wheel, trolley, or PU component configurations, or submit a general/custom enquiry on the right.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  href="/products"
                  className="inline-flex min-h-[44px] items-center rounded-[4px] bg-navy px-4 text-[13px] font-semibold text-white hover:bg-navy-800"
                >
                  Browse Catalogue
                </Link>
                <Link
                  href="/load-selector"
                  className="inline-flex min-h-[44px] items-center rounded-[4px] border border-rule-strong bg-white px-4 text-[13px] font-medium text-navy hover:border-navy"
                >
                  Load Selector
                </Link>
              </div>
            </div>
          ) : (
            <div className="rounded-[4px] border border-rule bg-white">
              <div className="flex items-center justify-between border-b border-rule bg-navy px-4 py-3 text-white">
                <span className="font-display text-[14px] font-semibold">
                  Selected Items ({items.length})
                </span>
                <span className="font-mono text-[11px] text-white/80">
                  ALL PRICES ON REQUEST
                </span>
              </div>

              <div className="divide-y divide-rule">
                {items.map((item) => (
                  <div key={item.key} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start">
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-[4px] border border-rule bg-white">
                      {item.imageUrl ? (
                        <Image
                          src={item.imageUrl}
                          alt={item.productName}
                          fill
                          sizes="80px"
                          className="object-contain p-1"
                        />
                      ) : null}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[13px] font-semibold text-navy">
                          {item.sku}
                        </span>
                        <span className="rounded-[2px] border border-rule bg-canvas-well px-2 py-0.5 text-[11px] font-medium text-ink">
                          {item.typeLabel}
                        </span>
                        <PriceOnRequestBadge />
                      </div>
                      <Link
                        href={`/products/${item.productSlug}`}
                        className="mt-1 block font-display text-[15px] font-semibold text-navy hover:underline"
                      >
                        {item.productName}
                      </Link>
                      <p className="mt-0.5 font-mono text-[12px] text-ink-muted tabular-nums-lining">
                        {item.wheelDiameterMm ? `${item.wheelDiameterMm} mm` : ""}
                        {item.wheelDiameterMm && item.loadKg ? " · " : ""}
                        {item.loadKg ? `${item.loadKg} kg rated` : ""}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        <div className="inline-flex items-center rounded-[4px] border border-rule-strong bg-white">
                          <button
                            type="button"
                            onClick={() => updateQty(item.key, Math.max(1, item.qty - 1))}
                            aria-label={`Decrease quantity for ${item.sku}`}
                            className="inline-flex h-[40px] w-[40px] items-center justify-center text-ink hover:bg-canvas-well"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <input
                            type="number"
                            min={1}
                            max={99999}
                            value={item.qty}
                            aria-label={`Quantity for ${item.sku}`}
                            onChange={(e) =>
                              updateQty(item.key, Math.max(1, Number(e.target.value) || 1))
                            }
                            className="h-[40px] w-14 border-x border-rule text-center font-mono text-[13px] text-ink tabular-nums-lining"
                          />
                          <button
                            type="button"
                            onClick={() => updateQty(item.key, item.qty + 1)}
                            aria-label={`Increase quantity for ${item.sku}`}
                            className="inline-flex h-[40px] w-[40px] items-center justify-center text-ink hover:bg-canvas-well"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <input
                          type="text"
                          value={item.note}
                          onChange={(e) => updateNote(item.key, e.target.value)}
                          placeholder="Item note (e.g. brake, plate, hardness)"
                          aria-label={`Technical note for ${item.sku}`}
                          className="h-[40px] flex-1 min-w-[180px] rounded-[4px] border border-rule-strong bg-white px-3 text-[12px] text-ink placeholder:text-ink-subtle"
                        />

                        <button
                          type="button"
                          onClick={() => removeItem(item.key)}
                          aria-label={`Remove ${item.sku} from quote`}
                          className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-[4px] border border-rule text-ink-muted hover:border-status-dangerInk hover:text-status-dangerInk"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Direct Phone Strip */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-rule bg-white px-4 py-3 text-[13px]">
            <span className="font-medium text-navy">Direct Technical Desk:</span>
            <div className="flex flex-wrap gap-4 font-mono tabular-nums-lining">
              <a
                href={`tel:${COMPANY_DEFAULTS.puMobile}`}
                className="inline-flex items-center gap-1.5 text-navy hover:text-orange"
              >
                <Phone className="h-3.5 w-3.5 text-orange" />
                {COMPANY_DEFAULTS.puMobile} (PU Components)
              </a>
              <a
                href={`tel:${COMPANY_DEFAULTS.castersMobile}`}
                className="inline-flex items-center gap-1.5 text-navy hover:text-orange"
              >
                <Phone className="h-3.5 w-3.5 text-orange" />
                {COMPANY_DEFAULTS.castersMobile} (Casters &amp; Trolleys)
              </a>
            </div>
          </div>
        </div>

        {/* Right: Enquiry Form */}
        <div className="lg:col-span-5">
          <EnquiryForm
            defaultType="QUOTE"
            items={items}
            onSuccess={() => {
              clearCart();
            }}
          />
        </div>
      </div>
    </div>
  );
}
