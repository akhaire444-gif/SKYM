import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@skym/db";
import { recordAuditLog } from "@skym/db";
import { QuotationUpsertSchema } from "@skym/catalogue";

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const parsed = QuotationUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const now = new Date();
  const ref = `QT-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}-${crypto
    .randomBytes(2)
    .toString("hex")
    .toUpperCase()}`;

  const created = await prisma.$transaction(async (tx) => {
    const q = await tx.quotation.create({
      data: {
        ref,
        enquiryId: d.enquiryId || null,
        customerName: d.customerName.trim(),
        customerCompany: d.customerCompany.trim(),
        customerPhone: d.customerPhone.trim(),
        customerEmail: d.customerEmail.trim(),
        customerCity: d.customerCity.trim(),
        status: d.status,
        validUntil: d.validUntil ? new Date(d.validUntil) : null,
        gstRate: d.gstRate,
        notes: d.notes.trim(),
        lines: {
          create: d.lines.map((l, idx) => ({
            variantId: l.variantId || null,
            sku: l.sku.trim(),
            description: l.description.trim(),
            qty: l.qty,
            unitPrice: l.unitPrice,
            order: idx + 1,
          })),
        },
      },
    });

    if (d.status === "SENT" && d.enquiryId) {
      await tx.enquiry.update({
        where: { id: d.enquiryId },
        data: { status: "QUOTED" },
      });
    }
    return q;
  });

  await recordAuditLog({
    userId: admin.id,
    action: "CREATE_QUOTATION",
    entityType: "Quotation",
    entityId: created.id,
    summary: `Created quotation ${created.ref} (${created.status})`,
  });

  return NextResponse.json({ id: created.id, ref: created.ref }, { status: 201 });
}
