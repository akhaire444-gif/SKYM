import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { getCompanySettings } from "@skym/catalogue/queries";
import { COMPANY_DEFAULTS, isDemoModeEnabled } from "@skym/catalogue";

export const dynamic = "force-dynamic";

export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const demoMode = isDemoModeEnabled();
  const settings = await getCompanySettings();
  const companyName = settings?.companyName || COMPANY_DEFAULTS.name;
  const address = settings?.address || COMPANY_DEFAULTS.address;
  const puMobile = settings?.puMobile || COMPANY_DEFAULTS.puMobile;
  const castersMobile = settings?.castersMobile || COMPANY_DEFAULTS.castersMobile;

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <SiteHeader
        companyName={companyName}
        address={address}
        puMobile={puMobile}
        castersMobile={castersMobile}
        email={settings?.email || undefined}
        logoUrl={settings?.logoUrl || "/brand/skym-logo.webp"}
      />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <SiteFooter
        companyName={companyName}
        subtitle={settings?.subtitle || COMPANY_DEFAULTS.subtitle}
        motto={settings?.motto || COMPANY_DEFAULTS.motto}
        slogan={settings?.slogan || COMPANY_DEFAULTS.slogan}
        address={address}
        puMobile={puMobile}
        castersMobile={castersMobile}
        email={settings?.email || undefined}
        gstin={settings?.gstin || undefined}
        demoMode={demoMode}
      />
    </div>
  );
}
