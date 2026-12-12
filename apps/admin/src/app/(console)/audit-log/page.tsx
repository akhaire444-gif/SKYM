import { prisma } from "@skym/db";

export const dynamic = "force-dynamic";

export default async function AdminAuditLogPage() {
  const logs = await prisma.auditLog.findMany({
    include: { user: { select: { email: true, name: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="space-y-5">
      <div className="border-b border-rule pb-4">
        <h1 className="font-display text-[26px] font-bold text-navy">Audit Log</h1>
        <p className="mt-1 text-[13px] text-ink-muted">
          Traceability log for product, category, enquiry, quotation, and settings changes.
        </p>
      </div>

      {logs.length === 0 ? (
        <div className="rounded-[4px] border border-rule bg-white p-10 text-center text-[14px] text-ink-muted">
          No audit events recorded yet.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[4px] border border-rule bg-white">
          <table className="w-full min-w-[720px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="bg-navy text-white">
                <th className="px-3 py-2.5">Timestamp</th>
                <th className="px-3 py-2.5">Actor</th>
                <th className="px-3 py-2.5">Action</th>
                <th className="px-3 py-2.5">Entity</th>
                <th className="px-3 py-2.5">Summary</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} className="border-b border-rule">
                  <td className="px-3 py-2.5 font-mono text-[11px] text-ink-muted">
                    {log.createdAt.toISOString().slice(0, 19).replace("T", " ")}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[12px]">
                    {log.user?.email || "System"}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[11px] font-semibold text-navy">
                    {log.action}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[11px] text-ink-muted">
                    {log.entityType}
                  </td>
                  <td className="px-3 py-2.5">{log.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
