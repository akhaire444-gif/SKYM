import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@skym/db";
import { EnquiryDetailClient } from "@/components/admin/EnquiryDetailClient";

export const dynamic = "force-dynamic";

export default async function AdminEnquiryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const enquiry = await prisma.enquiry.findUnique({
    where: { id },
    include: {
      items: { include: { product: true, variant: true } },
      quotations: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!enquiry) notFound();

  const files = Array.isArray(enquiry.files)
    ? (enquiry.files as Array<{ name: string; url: string; size: number }>)
    : [];

  return (
    <div className="space-y-6">
      <div className="border-b border-rule pb-4">
        <p className="text-[12px] text-ink-muted">
          <Link href="/enquiries" className="hover:text-navy">
            Enquiries
          </Link>{" "}
          / {enquiry.ref}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="font-display text-[26px] font-bold text-navy">{enquiry.ref}</h1>
          <span className="rounded-[2px] bg-navy px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white">
            {enquiry.status}
          </span>
          <span className="rounded-[2px] border border-rule bg-white px-2.5 py-0.5 font-mono text-[11px]">
            {enquiry.type}
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <div className="rounded-[4px] border border-rule bg-white p-5">
            <h2 className="font-display text-[16px] font-bold text-navy">
              Contact Details
            </h2>
            <dl className="mt-3 grid gap-3 text-[13px] sm:grid-cols-2">
              <div>
                <dt className="text-ink-muted">Contact Name</dt>
                <dd className="font-medium text-ink">{enquiry.contactName}</dd>
              </div>
              <div>
                <dt className="text-ink-muted">Company</dt>
                <dd className="font-medium text-ink">{enquiry.companyName || "—"}</dd>
              </div>
              <div>
                <dt className="text-ink-muted">Phone</dt>
                <dd className="font-mono font-medium text-navy">{enquiry.phone}</dd>
              </div>
              <div>
                <dt className="text-ink-muted">Email</dt>
                <dd className="font-mono text-ink">{enquiry.email || "—"}</dd>
              </div>
              <div>
                <dt className="text-ink-muted">City</dt>
                <dd className="text-ink">{enquiry.city || "—"}</dd>
              </div>
              <div>
                <dt className="text-ink-muted">Submitted</dt>
                <dd className="font-mono text-ink">
                  {enquiry.createdAt.toISOString().slice(0, 16).replace("T", " ")}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-[4px] border border-rule bg-white p-5">
            <h2 className="font-display text-[16px] font-bold text-navy">
              Requested Items ({enquiry.items.length})
            </h2>
            {enquiry.items.length === 0 ? (
              <p className="mt-2 text-[13px] text-ink-muted">No catalogue items attached.</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-rule bg-canvas-well">
                      <th className="px-3 py-2">Model / SKU</th>
                      <th className="px-3 py-2">Product</th>
                      <th className="px-3 py-2">Qty</th>
                      <th className="px-3 py-2">Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {enquiry.items.map((it) => (
                      <tr key={it.id} className="border-b border-rule">
                        <td className="px-3 py-2 font-mono font-semibold text-navy">
                          {it.variant?.printedCode || it.variant?.sku || "Custom"}
                        </td>
                        <td className="px-3 py-2">{it.product.name}</td>
                        <td className="px-3 py-2 font-mono">{it.qty}</td>
                        <td className="px-3 py-2 text-ink-muted">{it.note || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="rounded-[4px] border border-rule bg-white p-5">
            <h2 className="font-display text-[16px] font-bold text-navy">
              Message &amp; Attachments
            </h2>
            <p className="mt-2 whitespace-pre-line text-[13px] text-ink">
              {enquiry.message || "No additional message."}
            </p>
            {files.length > 0 ? (
              <ul className="mt-3 space-y-1.5 border-t border-rule pt-3 text-[12px]">
                {files.map((f, idx) => (
                  <li key={idx}>
                    <a
                      href={f.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-navy underline"
                    >
                      {f.name}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>

        <div className="space-y-5 lg:col-span-5">
          <EnquiryDetailClient
            enquiryId={enquiry.id}
            initialStatus={enquiry.status}
            initialNotes={enquiry.internalNotes}
          />

          {enquiry.quotations.length > 0 ? (
            <div className="rounded-[4px] border border-rule bg-white p-5">
              <h2 className="font-display text-[16px] font-bold text-navy">
                Linked Quotations
              </h2>
              <ul className="mt-3 space-y-2">
                {enquiry.quotations.map((q) => (
                  <li
                    key={q.id}
                    className="flex items-center justify-between rounded-[4px] border border-rule bg-canvas px-3 py-2 text-[13px]"
                  >
                    <div>
                      <span className="font-mono font-semibold text-navy">{q.ref}</span>
                      <span className="ml-2 font-mono text-[11px] text-ink-muted">
                        ({q.status})
                      </span>
                    </div>
                    <Link
                      href={`/quotations/${q.id}`}
                      className="font-semibold text-navy hover:underline"
                    >
                      Open Builder
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
