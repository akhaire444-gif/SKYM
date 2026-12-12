import Link from "next/link";
import { prisma } from "@skym/db";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  const [users, enquiries] = await Promise.all([
    prisma.user.findMany({
      where: { role: "CUSTOMER" },
      include: { _count: { select: { enquiries: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.enquiry.findMany({
      orderBy: { createdAt: "desc" },
    }),
  ]);

  // Combine registered customers and guest enquiry contacts cleanly
  const contacts = new Map<
    string,
    {
      key: string;
      name: string;
      company: string;
      phone: string;
      email: string;
      city: string;
      source: string;
      isDemo: boolean;
      enquiryCount: number;
      latestEnquiryId?: string;
      latestEnquiryRef?: string;
    }
  >();

  for (const u of users) {
    const key = u.email.toLowerCase();
    contacts.set(key, {
      key,
      name: u.name,
      company: u.company || "—",
      phone: u.phone || "—",
      email: u.email,
      city: u.city || "—",
      source: "Registered",
      isDemo: u.isDemo,
      enquiryCount: u._count.enquiries,
    });
  }

  for (const e of enquiries) {
    const key = (e.email || e.phone).trim().toLowerCase();
    const existing = contacts.get(key);
    if (existing) {
      if (!existing.latestEnquiryId) {
        existing.latestEnquiryId = e.id;
        existing.latestEnquiryRef = e.ref;
      }
      if (existing.source === "Guest Enquiry") {
        existing.enquiryCount += 1;
      }
    } else {
      contacts.set(key, {
        key,
        name: e.contactName,
        company: e.companyName || "—",
        phone: e.phone,
        email: e.email || "—",
        city: e.city || "—",
        source: "Guest Enquiry",
        isDemo: e.isDemo,
        enquiryCount: 1,
        latestEnquiryId: e.id,
        latestEnquiryRef: e.ref,
      });
    }
  }

  const list = Array.from(contacts.values());

  return (
    <div className="space-y-5">
      <div className="border-b border-rule pb-4">
        <h1 className="font-display text-[26px] font-bold text-navy">
          Customers ({list.length})
        </h1>
        <p className="mt-1 text-[13px] text-ink-muted">
          Derived from registered buyer accounts and enquiry submissions.
        </p>
      </div>

      {list.length === 0 ? (
        <div className="rounded-[4px] border border-rule bg-white p-10 text-center text-[14px] text-ink-muted">
          No customer accounts or enquiries recorded yet.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[4px] border border-rule bg-white">
          <table className="w-full min-w-[760px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="bg-navy text-white">
                <th className="px-3 py-2.5">Name / Company</th>
                <th className="px-3 py-2.5">Phone</th>
                <th className="px-3 py-2.5">Email</th>
                <th className="px-3 py-2.5">City</th>
                <th className="px-3 py-2.5">Type</th>
                <th className="px-3 py-2.5">Enquiries</th>
                <th className="px-3 py-2.5 text-right">Latest</th>
              </tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.key} className="border-b border-rule hover:bg-canvas">
                  <td className="px-3 py-2.5">
                    <p className="font-semibold text-navy">
                      {c.name}
                      {c.isDemo ? (
                        <span className="ml-2 rounded-[2px] border border-status-warnInk/30 bg-status-warnBg px-1.5 py-0.5 font-mono text-[10px] font-semibold text-status-warnInk">
                          DEMO
                        </span>
                      ) : null}
                    </p>
                    <p className="text-[11px] text-ink-muted">{c.company}</p>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[12px]">{c.phone}</td>
                  <td className="px-3 py-2.5 font-mono text-[12px]">{c.email}</td>
                  <td className="px-3 py-2.5">{c.city}</td>
                  <td className="px-3 py-2.5 font-mono text-[11px]">{c.source}</td>
                  <td className="px-3 py-2.5 font-mono">{c.enquiryCount}</td>
                  <td className="px-3 py-2.5 text-right">
                    {c.latestEnquiryId ? (
                      <Link
                        href={`/enquiries/${c.latestEnquiryId}`}
                        className="font-mono text-[12px] font-semibold text-navy underline"
                      >
                        {c.latestEnquiryRef}
                      </Link>
                    ) : (
                      "—"
                    )}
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
