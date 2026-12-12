"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { FileSpreadsheet, Save } from "lucide-react";

export function EnquiryDetailClient({
  enquiryId,
  initialStatus,
  initialNotes,
}: {
  enquiryId: string;
  initialStatus: "NEW" | "IN_REVIEW" | "QUOTED" | "CLOSED";
  initialNotes: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [internalNotes, setInternalNotes] = useState(initialNotes);
  const [saving, setSaving] = useState(false);
  const [converting, setConverting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch(`/admin/api/admin/enquiries/${enquiryId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, internalNotes }),
      });
      if (res.ok) {
        setNotice("Enquiry updated.");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleConvert() {
    setConverting(true);
    try {
      const res = await fetch(`/admin/api/admin/enquiries/${enquiryId}/convert`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok && data.quotationId) {
        router.push(`/quotations/${data.quotationId}`);
        router.refresh();
      }
    } finally {
      setConverting(false);
    }
  }

  return (
    <div className="space-y-4 rounded-[4px] border border-rule bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule pb-3">
        <h2 className="font-display text-[16px] font-bold text-navy">
          Review &amp; Quotation Action
        </h2>
        <button
          type="button"
          disabled={converting}
          onClick={handleConvert}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-[4px] bg-orange px-4 text-[13px] font-semibold text-navy-950 hover:bg-[#F37D47] disabled:opacity-60"
        >
          <FileSpreadsheet className="h-4 w-4" />
          {converting ? "Creating Draft..." : "Convert to Quotation"}
        </button>
      </div>

      <form onSubmit={handleSave} className="space-y-3">
        <div>
          <label htmlFor="enq-status" className="block text-[12px] font-semibold text-navy">
            Status
          </label>
          <select
            id="enq-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as typeof status)}
            className="mt-1 h-[40px] w-full rounded-[4px] border border-rule-strong bg-white px-3 text-[13px] font-medium"
          >
            <option value="NEW">NEW</option>
            <option value="IN_REVIEW">IN_REVIEW</option>
            <option value="QUOTED">QUOTED</option>
            <option value="CLOSED">CLOSED</option>
          </select>
        </div>

        <div>
          <label htmlFor="enq-notes" className="block text-[12px] font-semibold text-navy">
            Internal Staff Notes
          </label>
          <textarea
            id="enq-notes"
            rows={4}
            value={internalNotes}
            onChange={(e) => setInternalNotes(e.target.value)}
            placeholder="Record follow-up calls, technical checks, or pricing remarks..."
            className="mt-1 w-full rounded-[4px] border border-rule-strong p-3 text-[13px]"
          />
        </div>

        {notice ? (
          <p className="text-[12px] font-medium text-status-successInk">{notice}</p>
        ) : null}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-[4px] bg-navy px-4 text-[13px] font-semibold text-white"
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Review"}
        </button>
      </form>
    </div>
  );
}
