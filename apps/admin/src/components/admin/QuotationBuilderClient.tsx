"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Download,
  Mail,
  MessageCircle,
  Plus,
  Save,
  Send,
  Trash2,
} from "lucide-react";
import { calculateQuotationTotals, formatInr } from "@skym/catalogue";

export interface VariantPickerOption {
  id: string;
  sku: string;
  printedCode: string | null;
  productName: string;
  type: string;
  wheelDiameterMm: number | null;
  loadKg: number | null;
}

export interface QuotationLineState {
  variantId: string | null;
  sku: string;
  description: string;
  qty: number;
  unitPrice: number;
}

export interface QuotationBuilderProps {
  initialQuotation: {
    id?: string;
    ref?: string;
    enquiryId?: string | null;
    customerName: string;
    customerCompany: string;
    customerPhone: string;
    customerEmail: string;
    customerCity: string;
    status: "DRAFT" | "SENT";
    validUntil: string;
    gstRate: number;
    notes: string;
    lines: QuotationLineState[];
  };
  variantOptions: VariantPickerOption[];
  settings: {
    companyName: string;
    subtitle: string;
    address: string;
    puMobile: string;
    castersMobile: string;
    email: string;
    gstin: string;
    quotationTerms: string;
  };
}

export function QuotationBuilderClient({
  initialQuotation,
  variantOptions,
  settings,
}: QuotationBuilderProps) {
  const router = useRouter();
  const [customerName, setCustomerName] = useState(initialQuotation.customerName);
  const [customerCompany, setCustomerCompany] = useState(
    initialQuotation.customerCompany
  );
  const [customerPhone, setCustomerPhone] = useState(initialQuotation.customerPhone);
  const [customerEmail, setCustomerEmail] = useState(initialQuotation.customerEmail);
  const [customerCity, setCustomerCity] = useState(initialQuotation.customerCity);
  const [status, setStatus] = useState<"DRAFT" | "SENT">(initialQuotation.status);
  const [validUntil, setValidUntil] = useState(initialQuotation.validUntil);
  const [gstRate, setGstRate] = useState(initialQuotation.gstRate);
  const [notes, setNotes] = useState(initialQuotation.notes);
  const [lines, setLines] = useState<QuotationLineState[]>(initialQuotation.lines);
  const [pickerSearch, setPickerSearch] = useState("");
  const [selectedPickerId, setSelectedPickerId] = useState(
    variantOptions[0]?.id ?? ""
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const totals = calculateQuotationTotals(lines, Number(gstRate) || 0);

  const filteredVariants = pickerSearch.trim()
    ? variantOptions.filter((v) => {
        const q = pickerSearch.trim().toLowerCase();
        return (
          v.sku.toLowerCase().includes(q) ||
          (v.printedCode ?? "").toLowerCase().includes(q) ||
          v.productName.toLowerCase().includes(q)
        );
      })
    : variantOptions.slice(0, 60);

  function addSelectedVariant() {
    const found = variantOptions.find((v) => v.id === selectedPickerId);
    if (!found) return;
    const code = found.printedCode || found.sku;
    const details = [
      found.productName,
      found.type,
      found.wheelDiameterMm ? `${found.wheelDiameterMm}mm` : "",
      found.loadKg ? `${found.loadKg}kg` : "",
    ]
      .filter(Boolean)
      .join(" · ");
    setLines((prev) => [
      ...prev,
      { variantId: found.id, sku: code, description: details, qty: 1, unitPrice: 0 },
    ]);
  }

  function addCustomLine() {
    setLines((prev) => [
      ...prev,
      { variantId: null, sku: "CUSTOM", description: "", qty: 1, unitPrice: 0 },
    ]);
  }

  async function saveQuotation(nextStatus: "DRAFT" | "SENT") {
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      const payload = {
        enquiryId: initialQuotation.enquiryId ?? null,
        customerName,
        customerCompany,
        customerPhone,
        customerEmail,
        customerCity,
        status: nextStatus,
        validUntil: validUntil || null,
        gstRate: Number(gstRate) || 0,
        notes,
        lines: lines.map((l) => ({
          ...l,
          qty: Math.max(1, Number(l.qty) || 1),
          unitPrice: Math.max(0, Number(l.unitPrice) || 0),
        })),
      };

      const isEdit = Boolean(initialQuotation.id);
      const res = await fetch(
        isEdit
          ? `/admin/api/admin/quotations/${initialQuotation.id}`
          : "/admin/api/admin/quotations",
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to save quotation.");
        return;
      }
      setStatus(nextStatus);
      if (!isEdit && data.id) {
        router.push(`/quotations/${data.id}`);
        router.refresh();
      } else {
        setSavedMsg(`Quotation saved (${nextStatus}).`);
        router.refresh();
      }
    } catch {
      setError("Network error saving quotation.");
    } finally {
      setSaving(false);
    }
  }

  const shareSummary = encodeURIComponent(
    `Quotation ${initialQuotation.ref || ""} from ${settings.companyName}\nFor: ${
      customerCompany || customerName
    }\nGrand Total: ${formatInr(totals.grandTotal)} (incl. ${totals.gstRate}% GST)${
      validUntil ? `\nValid until: ${validUntil}` : ""
    }`
  );
  const cleanPhone = customerPhone.replace(/\D/g, "");
  const whatsappHref = cleanPhone
    ? `https://wa.me/${cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone}?text=${shareSummary}`
    : `https://wa.me/?text=${shareSummary}`;
  const mailtoHref = `mailto:${encodeURIComponent(customerEmail)}?subject=${encodeURIComponent(
    `Quotation ${initialQuotation.ref || ""} — ${settings.companyName}`
  )}&body=${shareSummary}`;

  return (
    <div className="space-y-5">
      {/* Header Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule pb-4">
        <div>
          <p className="text-[12px] text-ink-muted">
            <Link href="/quotations" className="hover:text-navy">
              Quotations
            </Link>{" "}
            / {initialQuotation.ref || "New Quotation"}
          </p>
          <div className="mt-1 flex items-center gap-2.5">
            <h1 className="font-display text-[24px] font-bold text-navy">
              {initialQuotation.ref || "New Quotation"}
            </h1>
            <span className="rounded-[2px] border border-rule bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-navy">
              {status}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => saveQuotation("DRAFT")}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[4px] border border-rule-strong bg-white px-3.5 text-[13px] font-semibold text-navy hover:border-navy"
          >
            <Save className="h-4 w-4" />
            Save Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => saveQuotation("SENT")}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[4px] bg-navy px-3.5 text-[13px] font-semibold text-white hover:bg-navy-800"
          >
            <Send className="h-4 w-4" />
            Mark Sent
          </button>

          {initialQuotation.id ? (
            <>
              <a
                href={`/admin/api/quotations/${initialQuotation.id}/pdf`}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[4px] bg-orange px-3.5 text-[13px] font-semibold text-navy-950 hover:bg-[#F37D47]"
              >
                <Download className="h-4 w-4" />
                Download PDF
              </a>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[4px] border border-rule-strong bg-white px-3 text-[12px] font-medium text-navy hover:border-navy"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </a>
              <a
                href={mailtoHref}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[4px] border border-rule-strong bg-white px-3 text-[12px] font-medium text-navy hover:border-navy"
              >
                <Mail className="h-4 w-4" />
                Email
              </a>
            </>
          ) : null}
        </div>
      </div>

      {error ? (
        <div className="rounded-[4px] border border-status-dangerInk/30 bg-status-dangerBg px-4 py-2 text-[13px] text-status-dangerInk">
          {error}
        </div>
      ) : null}
      {savedMsg ? (
        <div className="rounded-[4px] border border-status-successInk/30 bg-status-successBg px-4 py-2 text-[13px] text-status-successInk">
          {savedMsg}
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Left: Line-Item & Tax Builder */}
        <div className="space-y-4 rounded-[4px] border border-rule bg-white p-5 xl:col-span-6">
          <h2 className="font-display text-[16px] font-bold text-navy">
            Customer &amp; Line-Item Builder
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[12px] font-semibold text-navy">Contact Name *</label>
              <input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="mt-1 h-10 w-full rounded-[4px] border border-rule-strong px-3 text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-navy">Company</label>
              <input
                value={customerCompany}
                onChange={(e) => setCustomerCompany(e.target.value)}
                className="mt-1 h-10 w-full rounded-[4px] border border-rule-strong px-3 text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-navy">Phone</label>
              <input
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="mt-1 h-10 w-full rounded-[4px] border border-rule-strong px-3 font-mono text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-navy">Email</label>
              <input
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className="mt-1 h-10 w-full rounded-[4px] border border-rule-strong px-3 text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-navy">City</label>
              <input
                value={customerCity}
                onChange={(e) => setCustomerCity(e.target.value)}
                className="mt-1 h-10 w-full rounded-[4px] border border-rule-strong px-3 text-[13px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[12px] font-semibold text-navy">Valid Until</label>
                <input
                  type="date"
                  value={validUntil}
                  onChange={(e) => setValidUntil(e.target.value)}
                  className="mt-1 h-10 w-full rounded-[4px] border border-rule-strong px-2 font-mono text-[12px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-navy">GST Rate (%)</label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  step={0.5}
                  value={gstRate}
                  onChange={(e) => setGstRate(Number(e.target.value) || 0)}
                  className="mt-1 h-10 w-full rounded-[4px] border border-rule-strong px-2 font-mono text-[13px]"
                />
              </div>
            </div>
          </div>

          {/* Add Variant Picker */}
          <div className="rounded-[4px] border border-rule bg-canvas p-3 space-y-2">
            <p className="text-[12px] font-semibold text-navy">Add Catalogue Variant</p>
            <input
              type="search"
              value={pickerSearch}
              onChange={(e) => setPickerSearch(e.target.value)}
              placeholder="Filter variants by SKU or product name..."
              className="h-9 w-full rounded-[4px] border border-rule-strong bg-white px-2.5 text-[12px]"
            />
            <div className="flex flex-wrap gap-2">
              <select
                value={selectedPickerId}
                onChange={(e) => setSelectedPickerId(e.target.value)}
                className="h-9 flex-1 min-w-[200px] rounded-[4px] border border-rule-strong bg-white px-2 font-mono text-[12px]"
              >
                {filteredVariants.map((v) => (
                  <option key={v.id} value={v.id}>
                    {(v.printedCode || v.sku)} · {v.productName} ({v.type})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={addSelectedVariant}
                className="inline-flex h-9 items-center gap-1 rounded-[4px] bg-navy px-3 text-[12px] font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Add SKU
              </button>
              <button
                type="button"
                onClick={addCustomLine}
                className="inline-flex h-9 items-center gap-1 rounded-[4px] border border-rule-strong bg-white px-3 text-[12px] font-medium text-navy"
              >
                + Custom Line
              </button>
            </div>
          </div>

          {/* Lines */}
          <div className="space-y-2.5">
            {lines.map((line, idx) => (
              <div
                key={idx}
                className="grid gap-2 rounded-[4px] border border-rule bg-canvas p-2.5 sm:grid-cols-12 sm:items-center"
              >
                <div className="sm:col-span-3">
                  <input
                    value={line.sku}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((l, i) => (i === idx ? { ...l, sku: e.target.value } : l))
                      )
                    }
                    aria-label="Line SKU"
                    className="h-9 w-full rounded border border-rule-strong bg-white px-2 font-mono text-[12px]"
                  />
                </div>
                <div className="sm:col-span-4">
                  <input
                    value={line.description}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((l, i) =>
                          i === idx ? { ...l, description: e.target.value } : l
                        )
                      )
                    }
                    placeholder="Description"
                    aria-label="Line description"
                    className="h-9 w-full rounded border border-rule-strong bg-white px-2 text-[12px]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <input
                    type="number"
                    min={1}
                    value={line.qty}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((l, i) =>
                          i === idx ? { ...l, qty: Math.max(1, Number(e.target.value) || 1) } : l
                        )
                      )
                    }
                    aria-label="Quantity"
                    className="h-9 w-full rounded border border-rule-strong bg-white px-2 font-mono text-[12px]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <input
                    type="number"
                    min={0}
                    step={0.01}
                    value={line.unitPrice}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((l, i) =>
                          i === idx
                            ? { ...l, unitPrice: Math.max(0, Number(e.target.value) || 0) }
                            : l
                        )
                      )
                    }
                    aria-label="Unit price"
                    className="h-9 w-full rounded border border-rule-strong bg-white px-2 font-mono text-[12px]"
                  />
                </div>
                <div className="flex justify-end sm:col-span-1">
                  {lines.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove line"
                      className="p-1.5 text-status-dangerInk"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-navy">Quotation Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 w-full rounded-[4px] border border-rule-strong p-2.5 text-[13px]"
            />
          </div>

          {/* Summary */}
          <div className="rounded-[4px] border border-rule bg-canvas-well p-3.5 font-mono text-[13px] tabular-nums-lining space-y-1">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatInr(totals.subtotal)}</span>
            </div>
            <div className="flex justify-between text-ink-muted">
              <span>CGST ({totals.cgstRate}%)</span>
              <span>{formatInr(totals.cgst)}</span>
            </div>
            <div className="flex justify-between text-ink-muted">
              <span>SGST ({totals.sgstRate}%)</span>
              <span>{formatInr(totals.sgst)}</span>
            </div>
            <div className="flex justify-between border-t border-rule-strong pt-2 font-bold text-navy text-[15px]">
              <span>Grand Total</span>
              <span>{formatInr(totals.grandTotal)}</span>
            </div>
          </div>
        </div>

        {/* Right: Live A4 Paper PDF Preview */}
        <div className="rounded-[4px] border border-rule bg-white p-5 xl:col-span-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-[16px] font-bold text-navy">Live PDF Preview</h2>
            <span className="font-mono text-[11px] text-ink-muted">A4 · BLANK FIELDS OMITTED</span>
          </div>

          <div className="rounded-[2px] border border-rule-strong bg-white p-5 text-[12px]">
            <div className="flex flex-wrap justify-between gap-4 border-b-4 border-orange bg-navy p-4 text-white">
              <div>
                <p className="font-display text-[15px] font-bold">{settings.companyName}</p>
                <p className="text-[10px] text-white/80">{settings.subtitle}</p>
                <p className="mt-1 max-w-xs text-[10px] text-white/90">{settings.address}</p>
                <p className="mt-1 font-mono text-[10px]">
                  Mobile: {settings.puMobile} (PU) | {settings.castersMobile} (Casters)
                </p>
                {settings.email ? (
                  <p className="font-mono text-[10px]">Email: {settings.email}</p>
                ) : null}
                {settings.gstin ? (
                  <p className="font-mono text-[10px]">GSTIN: {settings.gstin}</p>
                ) : null}
              </div>
              <div className="text-right">
                <p className="font-display text-[16px] font-bold text-orange">QUOTATION</p>
                <p className="mt-1 font-mono text-[12px] font-bold">
                  {initialQuotation.ref || "DRAFT"}
                </p>
                {validUntil ? (
                  <p className="mt-1 font-mono text-[10px]">Valid until: {validUntil}</p>
                ) : null}
              </div>
            </div>

            <div className="mt-4 border-b border-rule pb-3">
              <p className="font-mono text-[10px] uppercase text-ink-muted">Quotation For</p>
              <p className="font-semibold text-navy">{customerCompany || customerName || "—"}</p>
              {customerCompany ? <p>Attn: {customerName}</p> : null}
              {customerCity ? <p className="text-ink-muted">{customerCity}</p> : null}
              {customerPhone ? <p className="font-mono text-[11px]">{customerPhone}</p> : null}
            </div>

            <table className="mt-4 w-full border-collapse text-left text-[11px]">
              <thead>
                <tr className="bg-navy text-white">
                  <th className="px-2 py-1.5">Model / SKU</th>
                  <th className="px-2 py-1.5">Description</th>
                  <th className="px-2 py-1.5 text-right">Qty</th>
                  <th className="px-2 py-1.5 text-right">Rate</th>
                  <th className="px-2 py-1.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {lines.map((l, idx) => (
                  <tr key={idx} className="border-b border-rule">
                    <td className="px-2 py-1.5 font-mono font-semibold text-navy">{l.sku}</td>
                    <td className="px-2 py-1.5">{l.description || "—"}</td>
                    <td className="px-2 py-1.5 text-right font-mono">{l.qty}</td>
                    <td className="px-2 py-1.5 text-right font-mono">
                      {formatInr(l.unitPrice)}
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono font-semibold">
                      {formatInr(l.qty * l.unitPrice)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-4 ml-auto w-56 rounded-[2px] border border-rule bg-canvas p-2.5 font-mono text-[11px] tabular-nums-lining space-y-1">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatInr(totals.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>CGST ({totals.cgstRate}%)</span>
                <span>{formatInr(totals.cgst)}</span>
              </div>
              <div className="flex justify-between">
                <span>SGST ({totals.sgstRate}%)</span>
                <span>{formatInr(totals.sgst)}</span>
              </div>
              <div className="flex justify-between border-t border-navy pt-1 font-bold text-navy">
                <span>Grand Total</span>
                <span>{formatInr(totals.grandTotal)}</span>
              </div>
            </div>

            {(notes || settings.quotationTerms) ? (
              <div className="mt-4 border-t border-rule pt-3 text-[11px] text-ink-muted space-y-1.5">
                {notes ? <p><strong className="text-navy">Notes:</strong> {notes}</p> : null}
                {settings.quotationTerms ? (
                  <p><strong className="text-navy">Terms:</strong> {settings.quotationTerms}</p>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
