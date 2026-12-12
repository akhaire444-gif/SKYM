import { getServerApi } from "@/lib/api";
import { QuotationBuilderClient } from "@/components/admin/QuotationBuilderClient";

export const dynamic = "force-dynamic";

export default async function NewQuotationPage() {
  const api = await getServerApi();
  const [metaRes, settingsRes] = await Promise.all([
    api.get("/api/v1/admin/quotations/meta"),
    api.get("/api/v1/admin/settings"),
  ]);

  const variants = metaRes.variants;
  const settings = settingsRes.settings;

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
        gstRate: metaRes.defaultGstRate ?? 18,
        notes: "",
        lines: [
          {
            variantId: variants[0]?.id ?? null,
            sku: variants[0]?.printedCode || variants[0]?.sku || "CUSTOM",
            description: variants[0]?.productName ?? "",
            qty: 1,
            unitPrice: 0,
          },
        ],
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
