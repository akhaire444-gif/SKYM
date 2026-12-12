import { getCompanySettings } from "@skym/catalogue/queries";
import { COMPANY_DEFAULTS } from "@skym/catalogue";
import { SettingsFormClient } from "@/components/admin/SettingsFormClient";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const settings = await getCompanySettings();

  return (
    <div className="space-y-5">
      <div className="border-b border-rule pb-4">
        <h1 className="font-display text-[26px] font-bold text-navy">Company Settings</h1>
        <p className="mt-1 text-[13px] text-ink-muted">
          Manage official SKYM TECH SOLUTIONS address, phone numbers, GSTIN, email, and quotation terms.
        </p>
      </div>

      <SettingsFormClient
        initial={{
          companyName: settings?.companyName || COMPANY_DEFAULTS.name,
          subtitle: settings?.subtitle || COMPANY_DEFAULTS.subtitle,
          motto: settings?.motto || COMPANY_DEFAULTS.motto,
          slogan: settings?.slogan || COMPANY_DEFAULTS.slogan,
          address: settings?.address || COMPANY_DEFAULTS.address,
          puMobile: settings?.puMobile || COMPANY_DEFAULTS.puMobile,
          castersMobile: settings?.castersMobile || COMPANY_DEFAULTS.castersMobile,
          email: settings?.email || "",
          gstin: settings?.gstin || "",
          logoUrl: settings?.logoUrl || "/brand/skym-logo.webp",
          defaultGstRate: settings?.defaultGstRate ?? 18,
          quotationTerms: settings?.quotationTerms || "",
        }}
      />
    </div>
  );
}
