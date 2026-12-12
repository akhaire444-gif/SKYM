import { prisma } from "@skym/db";
import { getCompanySettings } from "@skym/catalogue/queries";
import { COMPANY_DEFAULTS } from "@skym/catalogue";
import { QuotationBuilderClient } from "@/components/admin/QuotationBuilderClient";

export const dynamic = "force-dynamic";

export default async function NewQuotationPage() {
  const [variants, settings] = await Promise.all([
    prisma.variant.findMany({
      include: { product: { select: { name: true } } },
      orderBy: [{ sku: "asc" }],
    }),
    getCompanySettings(),
  ]);

  const validUntil = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  return (
    <QuotationBuilderClient
      initialQuotation={{
        customerName: "",
        customerCompany: "",
        customerPhone: "",
        customerEmail: "",
        customerCity: "",
        status: "DRAFT",
        validUntil,
        gstRate: settings?.defaultGstRate ?? 18,
        notes: "",
        lines: [
          {
            variantId: variants[0]?.id ?? null,
            sku: variants[0]?.printedCode || variants[0]?.sku || "CUSTOM",
            description: variants[0]?.product.name ?? "",
            qty: 1,
            unitPrice: 0,
          },
        ],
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
