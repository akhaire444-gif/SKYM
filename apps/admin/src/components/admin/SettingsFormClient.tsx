"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";

export function SettingsFormClient({
  initial,
}: {
  initial: {
    companyName: string;
    subtitle: string;
    motto: string;
    slogan: string;
    address: string;
    puMobile: string;
    castersMobile: string;
    email: string;
    gstin: string;
    logoUrl: string;
    defaultGstRate: number;
    quotationTerms: string;
  };
}) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch("/admin/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          defaultGstRate: Number(form.defaultGstRate) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to save settings.");
        return;
      }
      setNotice("Settings saved. Blank fields remain hidden on the public site and quotation PDFs.");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-5 rounded-[4px] border border-rule bg-white p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-[12px] font-semibold text-navy">Company Name *</label>
          <input
            required
            value={form.companyName}
            onChange={(e) => setForm((f) => ({ ...f, companyName: e.target.value }))}
            className="mt-1 h-10 w-full rounded-[4px] border border-rule-strong px-3 text-[14px]"
          />
        </div>
        <div>
          <label className="block text-[12px] font-semibold text-navy">Subtitle / Pillars</label>
          <input
            value={form.subtitle}
            onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))}
            className="mt-1 h-10 w-full rounded-[4px] border border-rule-strong px-3 text-[14px]"
          />
        </div>
        <div>
          <label className="block text-[12px] font-semibold text-navy">Motto</label>
          <input
            value={form.motto}
            onChange={(e) => setForm((f) => ({ ...f, motto: e.target.value }))}
            className="mt-1 h-10 w-full rounded-[4px] border border-rule-strong px-3 text-[14px]"
          />
        </div>
        <div>
          <label className="block text-[12px] font-semibold text-navy">Slogan</label>
          <input
            value={form.slogan}
            onChange={(e) => setForm((f) => ({ ...f, slogan: e.target.value }))}
            className="mt-1 h-10 w-full rounded-[4px] border border-rule-strong px-3 text-[14px]"
          />
        </div>
      </div>

      <div>
        <label className="block text-[12px] font-semibold text-navy">Works / Office Address *</label>
        <textarea
          rows={2}
          required
          value={form.address}
          onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
          className="mt-1 w-full rounded-[4px] border border-rule-strong p-3 text-[14px]"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-[12px] font-semibold text-navy">PU Components Mobile *</label>
          <input
            required
            value={form.puMobile}
            onChange={(e) => setForm((f) => ({ ...f, puMobile: e.target.value }))}
            className="mt-1 h-10 w-full rounded-[4px] border border-rule-strong px-3 font-mono text-[14px]"
          />
        </div>
        <div>
          <label className="block text-[12px] font-semibold text-navy">Casters &amp; Trolleys Mobile *</label>
          <input
            required
            value={form.castersMobile}
            onChange={(e) => setForm((f) => ({ ...f, castersMobile: e.target.value }))}
            className="mt-1 h-10 w-full rounded-[4px] border border-rule-strong px-3 font-mono text-[14px]"
          />
        </div>
        <div>
          <label className="block text-[12px] font-semibold text-navy">
            Company Email (hidden publicly while blank)
          </label>
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            placeholder="Leave blank until confirmed"
            className="mt-1 h-10 w-full rounded-[4px] border border-rule-strong px-3 text-[14px]"
          />
        </div>
        <div>
          <label className="block text-[12px] font-semibold text-navy">
            GSTIN (omitted from PDFs while blank)
          </label>
          <input
            value={form.gstin}
            onChange={(e) => setForm((f) => ({ ...f, gstin: e.target.value }))}
            placeholder="Leave blank until supplied"
            className="mt-1 h-10 w-full rounded-[4px] border border-rule-strong px-3 font-mono text-[14px]"
          />
        </div>
        <div>
          <label className="block text-[12px] font-semibold text-navy">Logo Path</label>
          <input
            value={form.logoUrl}
            onChange={(e) => setForm((f) => ({ ...f, logoUrl: e.target.value }))}
            className="mt-1 h-10 w-full rounded-[4px] border border-rule-strong px-3 font-mono text-[13px]"
          />
        </div>
        <div>
          <label className="block text-[12px] font-semibold text-navy">Default GST Rate (%)</label>
          <input
            type="number"
            min={0}
            max={50}
            step={0.5}
            value={form.defaultGstRate}
            onChange={(e) =>
              setForm((f) => ({ ...f, defaultGstRate: Number(e.target.value) || 0 }))
            }
            className="mt-1 h-10 w-full rounded-[4px] border border-rule-strong px-3 font-mono text-[14px]"
          />
        </div>
      </div>

      <div>
        <label className="block text-[12px] font-semibold text-navy">
          Quotation Terms &amp; Conditions (omitted from PDFs while blank)
        </label>
        <textarea
          rows={3}
          value={form.quotationTerms}
          onChange={(e) => setForm((f) => ({ ...f, quotationTerms: e.target.value }))}
          className="mt-1 w-full rounded-[4px] border border-rule-strong p-3 text-[13px]"
        />
      </div>

      {error ? (
        <div className="rounded-[4px] border border-status-dangerInk/30 bg-status-dangerBg px-3 py-2 text-[13px] text-status-dangerInk">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="rounded-[4px] border border-status-successInk/30 bg-status-successBg px-3 py-2 text-[13px] text-status-successInk">
          {notice}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={saving}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-[4px] bg-orange px-5 text-[14px] font-semibold text-navy-950 hover:bg-[#F37D47] disabled:opacity-60"
      >
        <Save className="h-4 w-4" />
        {saving ? "Saving..." : "Save Settings"}
      </button>
    </form>
  );
}
