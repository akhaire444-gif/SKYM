import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@skym/db";
import { recordAuditLog } from "@skym/db";

const SettingsSchema = z.object({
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
});

export async function PUT(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const parsed = SettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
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
    },
  });

  await recordAuditLog({
    userId: admin.id,
    action: "UPDATE_SETTINGS",
    entityType: "CompanySettings",
    entityId: updated.id,
    summary: "Updated company and quotation settings",
  });

  return NextResponse.json({ ok: true, settings: updated });
}
