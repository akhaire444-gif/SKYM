import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@skym/db";
import { recordAuditLog } from "@skym/db";
import { QuotationUpsertSchema } from "@skym/catalogue";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await context.params;
  const existing = await prisma.quotation.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Quotation not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = QuotationUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const updated = await prisma.$transaction(async (tx) => {
    await tx.quotationLine.deleteMany({ where: { quotationId: id } });
    const q = await tx.quotation.update({
      where: { id },
      data: {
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

    if (d.status === "SENT" && (d.enquiryId || existing.enquiryId)) {
      await tx.enquiry.update({
        where: { id: d.enquiryId || existing.enquiryId! },
        data: { status: "QUOTED" },
      });
    }
    return q;
  });

  await recordAuditLog({
    userId: admin.id,
    action: "UPDATE_QUOTATION",
    entityType: "Quotation",
    entityId: updated.id,
    summary: `Updated quotation ${updated.ref} (${updated.status})`,
  });

  return NextResponse.json({ ok: true, id: updated.id });
}
