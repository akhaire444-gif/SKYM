import { z } from "zod";
import { COMPANY_DEFAULTS } from "../../config/constants.js";
import { prisma } from "../../lib/prisma.js";

export const CompanySettingsDtoSchema = z.object({
  companyName: z.string(),
  subtitle: z.string(),
  motto: z.string(),
  slogan: z.string(),
  address: z.string(),
  puMobile: z.string(),
  castersMobile: z.string(),
  email: z.string(),
  gstin: z.string(),
  logoUrl: z.string(),
  defaultGstRate: z.number(),
  quotationTerms: z.string(),
  adminTwoFactorEnabled: z.boolean(),
});

export type CompanySettingsDto = z.infer<typeof CompanySettingsDtoSchema>;

export async function getCompanySettingsDto(): Promise<CompanySettingsDto> {
  const existing = await prisma.companySettings.findUnique({
    where: { singletonKey: "default" },
  });
  return {
    companyName: existing?.companyName || COMPANY_DEFAULTS.name,
    subtitle: existing?.subtitle || COMPANY_DEFAULTS.subtitle,
    motto: existing?.motto || COMPANY_DEFAULTS.motto,
    slogan: existing?.slogan || COMPANY_DEFAULTS.slogan,
    address: existing?.address || COMPANY_DEFAULTS.address,
    puMobile: existing?.puMobile || COMPANY_DEFAULTS.puMobile,
    castersMobile: existing?.castersMobile || COMPANY_DEFAULTS.castersMobile,
    email: existing?.email || "",
    gstin: existing?.gstin || "",
    logoUrl: existing?.logoUrl || "/brand/skym-logo.webp",
    defaultGstRate: existing?.defaultGstRate ?? 18,
    quotationTerms: existing?.quotationTerms || "",
    adminTwoFactorEnabled: existing?.adminTwoFactorEnabled ?? false,
  };
}
