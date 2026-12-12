import { notFound } from "next/navigation";
import { prisma } from "@skym/db";
import { getCompanySettings } from "@skym/catalogue/queries";
import { COMPANY_DEFAULTS } from "@skym/catalogue";
import { QuotationBuilderClient } from "@/components/admin/QuotationBuilderClient";

export const dynamic = "force-dynamic";

export default async function EditQuotationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [quotation, variants, settings] = await Promise.all([
    prisma.quotation.findUnique({
      where: { id },
      include: { lines: { orderBy: { order: "asc" } } },
    }),
    prisma.variant.findMany({
      include: { product: { select: { name: true } } },
      orderBy: [{ sku: "asc" }],
    }),
    getCompanySettings(),
  ]);

  if (!quotation) notFound();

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
        validUntil: quotation.validUntil
          ? quotation.validUntil.toISOString().slice(0, 10)
          : "",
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
      variantOptions={variants.map((v) => ({
        id: v.id,
        sku: v.sku,
        printedCode: v.printedCode,
        productName: v.product.name,
        type: v.type,
        wheelDiameterMm: v.wheelDiameterMm,
        loadKg: v.loadKg,
      }))}
      settings={{
        companyName: settings?.companyName || COMPANY_DEFAULTS.name,
        subtitle: settings?.subtitle || COMPANY_DEFAULTS.subtitle,
        address: settings?.address || COMPANY_DEFAULTS.address,
        puMobile: settings?.puMobile || COMPANY_DEFAULTS.puMobile,
        castersMobile: settings?.castersMobile || COMPANY_DEFAULTS.castersMobile,
        email: settings?.email || "",
        gstin: settings?.gstin || "",
        quotationTerms: settings?.quotationTerms || "",
      }}
    />
  );
}
