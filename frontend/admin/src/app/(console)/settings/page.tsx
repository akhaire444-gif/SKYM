import { getServerApi } from "@/lib/api";
import { SettingsFormClient } from "@/components/admin/SettingsFormClient";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const api = await getServerApi();
  const { settings } = await api.get("/api/v1/admin/settings");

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
          companyName: settings.companyName,
          subtitle: settings.subtitle,
          motto: settings.motto,
          slogan: settings.slogan,
          address: settings.address,
          puMobile: settings.puMobile,
          castersMobile: settings.castersMobile,
          email: settings.email,
          gstin: settings.gstin,
          logoUrl: settings.logoUrl,
          defaultGstRate: settings.defaultGstRate,
          quotationTerms: settings.quotationTerms,
        }}
      />
    </div>
  );
}
