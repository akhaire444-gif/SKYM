import Link from "next/link";
import { getServerApi } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function AdminEnquiriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const statusFilter =
    typeof sp.status === "string" &&
    ["NEW", "IN_REVIEW", "QUOTED", "CLOSED"].includes(sp.status)
      ? (sp.status as "NEW" | "IN_REVIEW" | "QUOTED" | "CLOSED")
      : "";

  const api = await getServerApi();
  const res = await api.get("/api/v1/admin/enquiries", {
    query: {
      page: 1,
      pageSize: 200,
      status: statusFilter || "ALL",
    },
  });
  const enquiries = res.items;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-4">
        <div>
          <h1 className="font-display text-[26px] font-bold text-navy">
            Enquiries Inbox ({enquiries.length})
          </h1>
          <p className="mt-1 text-[13px] text-ink-muted">
            Review RFQs, custom PU development requests, and convert to GST quotations.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {["", "NEW", "IN_REVIEW", "QUOTED", "CLOSED"].map((st) => (
            <Link
              key={st || "ALL"}
              href={st ? `/enquiries?status=${st}` : "/enquiries"}
              className={`inline-flex min-h-[36px] items-center rounded-[4px] border px-3 font-mono text-[12px] font-medium ${
                statusFilter === st
                  ? "border-navy bg-navy text-white"
                  : "border-rule bg-white text-ink hover:border-navy"
              }`}
            >
              {st || "ALL"}
            </Link>
          ))}
        </div>
      </div>

      {enquiries.length === 0 ? (
        <div className="rounded-[4px] border border-rule bg-white p-10 text-center text-[14px] text-ink-muted">
          No enquiries match this filter.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[4px] border border-rule bg-white">
          <table className="w-full min-w-[780px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="bg-navy text-white">
                <th className="px-3 py-2.5">Ref</th>
                <th className="px-3 py-2.5">Contact / Company</th>
                <th className="px-3 py-2.5">Phone / Email</th>
                <th className="px-3 py-2.5">Type</th>
                <th className="px-3 py-2.5">Items</th>
                <th className="px-3 py-2.5">Quotes</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Date</th>
                <th className="px-3 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {enquiries.map((e) => (
                <tr key={e.id} className="border-b border-rule hover:bg-canvas">
                  <td className="px-3 py-2.5 font-mono font-semibold text-navy">
                    <span>{e.ref}</span>
                    {e.isDemo ? (
                      <span className="ml-2 rounded-[2px] border border-status-warnInk/30 bg-status-warnBg px-1.5 py-0.5 text-[10px] font-semibold text-status-warnInk">
                        DEMO
                      </span>
                    ) : null}
                  </td>
                  <td className="px-3 py-2.5">
                    <p className="font-medium text-ink">{e.companyName || e.contactName}</p>
                    {e.companyName ? (
                      <p className="text-[11px] text-ink-muted">{e.contactName}</p>
                    ) : null}
                  </td>
                  <td className="px-3 py-2.5">
                    <p className="font-mono text-[12px]">{e.phone}</p>
                    {e.email ? <p className="text-[11px] text-ink-muted">{e.email}</p> : null}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[11px]">{e.type}</td>
                  <td className="px-3 py-2.5 font-mono">{e.itemCount}</td>
                  <td className="px-3 py-2.5 font-mono">{e.quotationCount}</td>
                  <td className="px-3 py-2.5">
                    <span className="rounded-[2px] border border-rule bg-canvas-well px-2 py-0.5 font-mono text-[11px] font-semibold text-navy">
                      {e.status}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[12px] text-ink-muted">
                    {e.createdAt.slice(0, 10)}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <Link
                      href={`/enquiries/${e.id}`}
                      className="inline-flex min-h-[34px] items-center rounded-[4px] border border-rule-strong px-3 text-[12px] font-medium text-navy hover:border-navy"
                    >
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
