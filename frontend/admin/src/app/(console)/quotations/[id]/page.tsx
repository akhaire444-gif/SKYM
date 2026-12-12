import { notFound } from "next/navigation";
import { getServerApi } from "@/lib/api";
import { QuotationBuilderClient } from "@/components/admin/QuotationBuilderClient";

export const dynamic = "force-dynamic";

export default async function EditQuotationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const api = await getServerApi();
  const [res, settingsRes] = await Promise.all([
    api.get("/api/v1/admin/quotations/{id}", { params: { id } }).catch(() => null),
    api.get("/api/v1/admin/settings"),
  ]);

  if (!res?.quotation) notFound();
  const { quotation, variants } = res;
  const settings = settingsRes.settings;

  return (
    <QuotationBuilderClient
      initialQuotation={{
        id: quotation.id,
        ref: quotation.ref,
        enquiryId: quotation.enquiryId,
        customerName: quotation.customerName,
        customerCompany: quotation.customerCompany,
        customerPhone: quotation.customerPhone,
        customerEmail: quotation.customerEmail,
        customerCity: quotation.customerCity,
        status: quotation.status,
        validUntil: quotation.validUntil ? quotation.validUntil.slice(0, 10) : "",
        gstRate: quotation.gstRate,
        notes: quotation.notes,
        lines: quotation.lines.map((l) => ({
          variantId: l.variantId,
          sku: l.sku,
          description: l.description,
          qty: l.qty,
          unitPrice: l.unitPrice,
        })),
      }}
      variantOptions={variants}
      settings={{
        companyName: settings.companyName,
        subtitle: settings.subtitle,
        address: settings.address,
        puMobile: settings.puMobile,
        castersMobile: settings.castersMobile,
        email: settings.email,
        gstin: settings.gstin,
        quotationTerms: settings.quotationTerms,
      }}
    />
  );
}
