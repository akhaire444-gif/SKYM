import { redirect } from "next/navigation";
import Link from "next/link";
import { Download, CheckCircle2, Clock } from "lucide-react";
import { getServerApi } from "@/lib/api";
import { formatInr } from "@/lib/formatters";

export const dynamic = "force-dynamic";

const STEPS = ["NEW", "IN_REVIEW", "QUOTED", "CLOSED"] as const;
const STEP_LABELS: Record<string, string> = {
  NEW: "Submitted",
  IN_REVIEW: "In Review",
  QUOTED: "Quoted",
  CLOSED: "Closed",
};

export default async function MyEnquiriesPage() {
  const api = await getServerApi();
  const me = await api.get("/api/v1/customer/auth/me").catch(() => null);
  if (!me?.user?.id || me.user.role !== "CUSTOMER") {
    redirect("/login?as=customer&callbackUrl=/my-enquiries");
  }

  const res = await api.get("/api/v1/customer/enquiries", {
    query: { page: 1, pageSize: 100 },
  });
  const enquiries = res.items;

  return (
    <div className="mx-auto max-w-container-max px-4 py-8 sm:px-5">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-5">
        <div>
          <h1 className="font-display text-[28px] font-bold text-navy">My Enquiries</h1>
          <p className="mt-1 text-[14px] text-ink-muted">
            Signed in as <strong className="text-ink">{me.user.name}</strong> ({me.user.email})
          </p>
        </div>
        <Link
          href="/quote"
          className="inline-flex min-h-[44px] items-center rounded-[4px] bg-orange px-4 text-[13px] font-semibold text-navy-950 hover:bg-[#F37D47]"
        >
          New Quote Request
        </Link>
      </div>

      {enquiries.length === 0 ? (
        <div className="mt-8 rounded-[4px] border border-rule bg-white p-10 text-center">
          <h2 className="font-display text-[18px] font-bold text-navy">
            No enquiries submitted yet
          </h2>
          <p className="mt-2 text-[14px] text-ink-muted">
            Add casters, wheels, trolleys, or PU components to your Quote List to submit an RFQ.
          </p>
          <Link
            href="/products"
            className="mt-5 inline-flex min-h-[44px] items-center rounded-[4px] bg-navy px-5 text-[13px] font-semibold text-white"
          >
            Browse Catalogue
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {enquiries.map((enq) => {
            const currentIdx = STEPS.indexOf(enq.status);
            const latestQuote = enq.quotations[0] ?? null;

            return (
              <article key={enq.id} className="rounded-[4px] border border-rule bg-white">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule bg-canvas-well px-5 py-3.5">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-[15px] font-bold text-navy">
                      {enq.ref}
                    </span>
                    <span className="rounded-[2px] border border-rule-strong bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-ink">
                      {enq.type}
                    </span>
                    <span className="rounded-[2px] bg-navy px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white">
                      {STEP_LABELS[enq.status] ?? enq.status}
                    </span>
                  </div>
                  <span className="font-mono text-[12px] text-ink-muted">
                    {enq.createdAt.slice(0, 10)}
                  </span>
                </div>

                <div className="p-5">
                  <div className="grid grid-cols-2 gap-2 border-b border-rule pb-5 sm:grid-cols-4">
                    {STEPS.map((step, idx) => {
                      const done = idx <= currentIdx;
                      return (
                        <div
                          key={step}
                          className={`flex items-center gap-2 rounded-[4px] border px-3 py-2 text-[12px] font-medium ${
                            done
                              ? "border-navy bg-navy/5 text-navy"
                              : "border-rule bg-canvas text-ink-subtle"
                          }`}
                        >
                          {done ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-navy" />
                          ) : (
                            <Clock className="h-4 w-4 shrink-0 text-ink-subtle" />
                          )}
                          <span>{STEP_LABELS[step]}</span>
                        </div>
                      );
                    })}
                  </div>

                  {latestQuote ? (
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-[4px] border border-navy/25 bg-canvas p-4">
                      <div>
                        <p className="font-mono text-[11px] font-semibold uppercase text-orange">
                          Quotation Issued
                        </p>
                        <p className="mt-0.5 font-display text-[17px] font-bold text-navy">
                          {latestQuote.ref} · {formatInr(latestQuote.totals.grandTotal)}
                        </p>
                        <p className="mt-0.5 font-mono text-[12px] text-ink-muted">
                          Incl. {latestQuote.gstRate}% GST
                          {latestQuote.validUntil
                            ? ` · Valid until ${latestQuote.validUntil.slice(0, 10)}`
                            : ""}
                        </p>
                      </div>
                      <a
                        href={`/api/v1/customer/quotations/${latestQuote.id}/pdf`}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-[4px] bg-orange px-4 text-[13px] font-semibold text-navy-950 hover:bg-[#F37D47]"
                      >
                        <Download className="h-4 w-4" />
                        Download Quotation PDF
                      </a>
                    </div>
                  ) : null}

                  {enq.items.length > 0 ? (
                    <div className="mt-5 overflow-x-auto">
                      <table className="w-full border-collapse text-left text-[13px]">
                        <thead>
                          <tr className="border-b border-rule bg-canvas-well">
                            <th className="px-3 py-2 font-display text-[12px] text-navy">
                              Model Code
                            </th>
                            <th className="px-3 py-2 font-display text-[12px] text-navy">
                              Product
                            </th>
                            <th className="px-3 py-2 font-display text-[12px] text-navy">
                              Qty
                            </th>
                            <th className="px-3 py-2 font-display text-[12px] text-navy">
                              Notes
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {enq.items.map((item) => (
                            <tr key={item.id} className="border-b border-rule">
                              <td className="px-3 py-2 font-mono font-semibold text-navy">
                                {item.modelCode}
                              </td>
                              <td className="px-3 py-2">{item.productName}</td>
                              <td className="px-3 py-2 font-mono tabular-nums-lining">
                                {item.qty}
                              </td>
                              <td className="px-3 py-2 text-ink-muted">
                                {item.note || "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : null}

                  {enq.message ? (
                    <p className="mt-4 whitespace-pre-line rounded-[4px] border border-rule bg-canvas p-3 text-[13px] text-ink-muted">
                      {enq.message}
                    </p>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
