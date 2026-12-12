import Link from "next/link";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { prisma } from "@skym/db";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [
    newCount,
    inReviewCount,
    quotedCount,
    verificationCount,
    recentEnquiries,
    enquiryItems,
    totalProducts,
  ] = await Promise.all([
    prisma.enquiry.count({ where: { status: "NEW" } }),
    prisma.enquiry.count({ where: { status: "IN_REVIEW" } }),
    prisma.enquiry.count({ where: { status: "QUOTED" } }),
    prisma.variant.count({ where: { needsVerification: true } }),
    prisma.enquiry.findMany({
      include: { _count: { select: { items: true } } },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.enquiryItem.findMany({
      include: { product: { include: { category: true } } },
    }),
    prisma.product.count(),
  ]);

  // Compute most-requested categories from actual EnquiryItem rows
  const categoryCounts = new Map<string, { name: string; count: number }>();
  for (const item of enquiryItems) {
    const slug = item.product.category.slug;
    const prev = categoryCounts.get(slug);
    if (prev) {
      prev.count += 1;
    } else {
      categoryCounts.set(slug, { name: item.product.category.name, count: 1 });
    }
  }
  const topCategories = Array.from(categoryCounts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
  const maxCatCount = topCategories[0]?.count || 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-4">
        <div>
          <h1 className="font-display text-[26px] font-bold text-navy">Admin Dashboard</h1>
          <p className="mt-1 text-[13px] text-ink-muted">
            Live catalogue and enquiry figures computed from database ({totalProducts} product families).
          </p>
        </div>
        <div className="flex gap-2.5">
          <Link
            href="/products/new"
            className="inline-flex min-h-[40px] items-center rounded-[4px] bg-orange px-3.5 text-[13px] font-semibold text-navy-950 hover:bg-[#F37D47]"
          >
            + New Product Family
          </Link>
          <Link
            href="/quotations/new"
            className="inline-flex min-h-[40px] items-center rounded-[4px] bg-navy px-3.5 text-[13px] font-semibold text-white hover:bg-navy-800"
          >
            + New Quotation
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[4px] border border-rule bg-white p-4">
          <p className="text-[12px] font-medium text-ink-muted">New Enquiries</p>
          <p className="mt-2 font-mono text-[28px] font-bold text-navy tabular-nums-lining">
            {newCount}
          </p>
        </div>
        <div className="rounded-[4px] border border-rule bg-white p-4">
          <p className="text-[12px] font-medium text-ink-muted">In-Review Enquiries</p>
          <p className="mt-2 font-mono text-[28px] font-bold text-navy tabular-nums-lining">
            {inReviewCount}
          </p>
        </div>
        <div className="rounded-[4px] border border-rule bg-white p-4">
          <p className="text-[12px] font-medium text-ink-muted">Quoted Enquiries</p>
          <p className="mt-2 font-mono text-[28px] font-bold text-navy tabular-nums-lining">
            {quotedCount}
          </p>
        </div>
        <Link
          href="/products?verify=1"
          className="rounded-[4px] border border-rule bg-white p-4 transition-colors hover:border-navy"
        >
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-medium text-ink-muted">Needs Verification Queue</p>
            <AlertTriangle className="h-4 w-4 text-orange" />
          </div>
          <p className="mt-2 font-mono text-[28px] font-bold text-navy tabular-nums-lining">
            {verificationCount}
          </p>
          <p className="mt-1 text-[11px] text-ink-muted">Catalogue variants flagged</p>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent Enquiries */}
        <section className="rounded-[4px] border border-rule bg-white lg:col-span-8">
          <div className="flex items-center justify-between border-b border-rule px-4 py-3">
            <h2 className="font-display text-[16px] font-bold text-navy">Recent Enquiries</h2>
            <Link
              href="/enquiries"
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-navy hover:underline"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentEnquiries.length === 0 ? (
            <div className="p-8 text-center text-[13px] text-ink-muted">
              No enquiries received yet. Enquiries submitted via /quote, /custom-development, or /contact will appear here.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-rule bg-canvas-well">
                    <th className="px-3 py-2 font-display text-[12px] text-navy">Ref</th>
                    <th className="px-3 py-2 font-display text-[12px] text-navy">Contact / Company</th>
                    <th className="px-3 py-2 font-display text-[12px] text-navy">Type</th>
                    <th className="px-3 py-2 font-display text-[12px] text-navy">Items</th>
                    <th className="px-3 py-2 font-display text-[12px] text-navy">Status</th>
                    <th className="px-3 py-2 text-right font-display text-[12px] text-navy">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {recentEnquiries.map((enq) => (
                    <tr key={enq.id} className="border-b border-rule hover:bg-canvas">
                      <td className="px-3 py-2.5 font-mono font-semibold text-navy">
                        <span>{enq.ref}</span>
                        {enq.isDemo ? (
                          <span className="ml-2 rounded-[2px] border border-status-warnInk/30 bg-status-warnBg px-1.5 py-0.5 text-[10px] font-semibold text-status-warnInk">
                            DEMO
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3 py-2.5">
                        <p className="font-medium text-ink">{enq.companyName || enq.contactName}</p>
                        <p className="text-[11px] text-ink-muted">{enq.phone}</p>
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[11px]">{enq.type}</td>
                      <td className="px-3 py-2.5 font-mono tabular-nums-lining">
                        {enq._count.items}
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="rounded-[2px] border border-rule bg-canvas-well px-2 py-0.5 font-mono text-[11px] font-semibold text-navy">
                          {enq.status}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <Link
                          href={`/enquiries/${enq.id}`}
                          className="inline-flex min-h-[32px] items-center rounded-[4px] border border-rule-strong px-2.5 text-[12px] font-medium text-navy hover:border-navy"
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
        </section>

        {/* Most-Requested Categories */}
        <section className="rounded-[4px] border border-rule bg-white p-4 lg:col-span-4">
          <h2 className="font-display text-[16px] font-bold text-navy">
            Most-Requested Categories
          </h2>
          <p className="mt-0.5 text-[12px] text-ink-muted">Computed from enquiry line items</p>

          {topCategories.length === 0 ? (
            <p className="mt-6 text-[13px] text-ink-muted">
              No category demand data yet. Category volumes appear once enquiries include catalogue items.
            </p>
          ) : (
            <div className="mt-4 space-y-3.5">
              {topCategories.map((cat) => (
                <div key={cat.name}>
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-medium text-ink">{cat.name}</span>
                    <span className="font-mono text-[12px] font-semibold text-navy tabular-nums-lining">
                      {cat.count}
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full rounded-[2px] bg-canvas-well">
                    <div
                      className="h-2 rounded-[2px] bg-orange"
                      style={{ width: `${Math.round((cat.count / maxCatCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
