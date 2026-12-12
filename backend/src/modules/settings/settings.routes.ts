import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { requireAdmin } from "../../plugins/auth-guards.js";
import { recordAuditLog } from "../audit/audit.service.js";
import { CompanySettingsDtoSchema, getCompanySettingsDto } from "./settings.service.js";
import { ErrorResponseSchema } from "../../lib/errors.js";

export const UpdateSettingsBodySchema = z.object({
  companyName: z.string().min(2).max(160),
  subtitle: z.string().max(200),
  motto: z.string().max(200),
  slogan: z.string().max(200),
  address: z.string().min(5).max(400),
  puMobile: z.string().min(6).max(30),
  castersMobile: z.string().min(6).max(30),
  email: z.union([z.string().email(), z.literal("")]).default(""),
  gstin: z.string().max(30).default(""),
  logoUrl: z.string().min(1).default("/brand/skym-logo.webp"),
  defaultGstRate: z.number().min(0).max(50).default(18),
  quotationTerms: z.string().max(4000).default(""),
  adminTwoFactorEnabled: z.boolean().optional(),
});

export async function registerSettingsRoutes(app: FastifyInstance): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>();

  r.get(
    "/api/v1/admin/settings",
    {
      schema: {
        tags: ["Admin"],
        summary: "Get company and quotation settings",
        response: {
          200: z.object({ settings: CompanySettingsDtoSchema }),
          401: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      await requireAdmin(req, reply);
      const settings = await getCompanySettingsDto();
      return { settings };
    }
  );

  r.put(
    "/api/v1/admin/settings",
    {
      schema: {
        tags: ["Admin"],
        summary: "Update company and quotation settings",
        body: UpdateSettingsBodySchema,
        response: {
          200: z.object({ ok: z.literal(true), settings: CompanySettingsDtoSchema }),
          400: ErrorResponseSchema,
          401: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      const admin = await requireAdmin(req, reply);
      const d = req.body;
      const updated = await prisma.companySettings.upsert({
        where: { singletonKey: "default" },
        update: {
          companyName: d.companyName.trim(),
          subtitle: d.subtitle.trim(),
          motto: d.motto.trim(),
          slogan: d.slogan.trim(),
          address: d.address.trim(),
          puMobile: d.puMobile.trim(),
          castersMobile: d.castersMobile.trim(),
          email: d.email.trim(),
          gstin: d.gstin.trim().toUpperCase(),
          logoUrl: d.logoUrl.trim(),
          defaultGstRate: d.defaultGstRate,
          quotationTerms: d.quotationTerms.trim(),
          ...(d.adminTwoFactorEnabled !== undefined
            ? { adminTwoFactorEnabled: d.adminTwoFactorEnabled }
            : {}),
        },
        create: {
          singletonKey: "default",
          companyName: d.companyName.trim(),
          subtitle: d.subtitle.trim(),
          motto: d.motto.trim(),
          slogan: d.slogan.trim(),
          address: d.address.trim(),
          puMobile: d.puMobile.trim(),
          castersMobile: d.castersMobile.trim(),
          email: d.email.trim(),
          gstin: d.gstin.trim().toUpperCase(),
          logoUrl: d.logoUrl.trim(),
          defaultGstRate: d.defaultGstRate,
          quotationTerms: d.quotationTerms.trim(),
          adminTwoFactorEnabled: d.adminTwoFactorEnabled ?? false,
        },
      });

      await recordAuditLog({
        userId: admin.id,
        action: "UPDATE_SETTINGS",
        entityType: "CompanySettings",
        entityId: updated.id,
        summary: "Updated company and quotation settings",
      });

      const settings = await getCompanySettingsDto();
      return { ok: true as const, settings };
    }
  );
}
