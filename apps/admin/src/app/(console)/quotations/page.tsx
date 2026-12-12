import Link from "next/link";
import { Plus, Download } from "lucide-react";
import { prisma } from "@skym/db";
import { calculateQuotationTotals, formatInr } from "@skym/catalogue";

export const dynamic = "force-dynamic";

export default async function AdminQuotationsPage() {
  const quotations = await prisma.quotation.findMany({
    include: { lines: true, enquiry: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule pb-4">
        <div>
          <h1 className="font-display text-[26px] font-bold text-navy">
            Quotations ({quotations.length})
          </h1>
          <p className="mt-1 text-[13px] text-ink-muted">
            Build GST quotations, preview live PDFs, and share via WhatsApp or email.
          </p>
        </div>
        <Link
          href="/quotations/new"
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[4px] bg-orange px-4 text-[13px] font-semibold text-navy-950 hover:bg-[#F37D47]"
        >
          <Plus className="h-4 w-4" />
          New Quotation
        </Link>
      </div>

      {quotations.length === 0 ? (
        <div className="rounded-[4px] border border-rule bg-white p-10 text-center text-[14px] text-ink-muted">
          No quotations created yet. Convert an enquiry or click &ldquo;New Quotation&rdquo;.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[4px] border border-rule bg-white">
          <table className="w-full min-w-[760px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="bg-navy text-white">
                <th className="px-3 py-2.5">Ref</th>
                <th className="px-3 py-2.5">Customer / Company</th>
                <th className="px-3 py-2.5">Enquiry</th>
                <th className="px-3 py-2.5">Lines</th>
                <th className="px-3 py-2.5">Grand Total</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {quotations.map((q) => {
                const totals = calculateQuotationTotals(q.lines, q.gstRate);
                return (
                  <tr key={q.id} className="border-b border-rule hover:bg-canvas">
                    <td className="px-3 py-2.5 font-mono font-semibold text-navy">
                      <span>{q.ref}</span>
                      {q.isDemo ? (
                        <span className="ml-2 rounded-[2px] border border-status-warnInk/30 bg-status-warnBg px-1.5 py-0.5 text-[10px] font-semibold text-status-warnInk">
                          DEMO
                        </span>
                      ) : null}
                    </td>
                    <td className="px-3 py-2.5">{q.customerCompany || q.customerName}</td>
                    <td className="px-3 py-2.5 font-mono text-[12px] text-ink-muted">
                      {q.enquiry?.ref || "Direct"}
                    </td>
                    <td className="px-3 py-2.5 font-mono">{q.lines.length}</td>
                    <td className="px-3 py-2.5 font-mono font-semibold text-navy tabular-nums-lining">
                      {formatInr(totals.grandTotal)}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="rounded-[2px] border border-rule bg-canvas-well px-2 py-0.5 font-mono text-[11px] font-semibold">
                        {q.status}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right space-x-2">
                      <a
                        href={`/admin/api/quotations/${q.id}/pdf`}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-[4px] border border-rule px-2.5 text-[12px] font-medium text-ink hover:border-navy"
                      >
                        <Download className="h-3.5 w-3.5" /> PDF
                      </a>
                      <Link
                        href={`/quotations/${q.id}`}
                        className="inline-flex min-h-[32px] items-center rounded-[4px] bg-navy px-3 text-[12px] font-semibold text-white"
                      >
                        Edit
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
