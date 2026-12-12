import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@skym/db";
import { getCompanySettings } from "@skym/catalogue/queries";
import { recordAuditLog } from "@skym/db";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await context.params;
  const [enquiry, settings] = await Promise.all([
    prisma.enquiry.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: true,
            variant: true,
          },
        },
      },
    }),
    getCompanySettings(),
  ]);

  if (!enquiry) {
    return NextResponse.json({ error: "Enquiry not found" }, { status: 404 });
  }

  const now = new Date();
  const ref = `QT-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}-${crypto
    .randomBytes(2)
    .toString("hex")
    .toUpperCase()}`;

  const validUntil = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000);

  const quotation = await prisma.$transaction(async (tx) => {
    const q = await tx.quotation.create({
      data: {
        ref,
        enquiryId: enquiry.id,
        isDemo: enquiry.isDemo,
        customerName: enquiry.contactName,
        customerCompany: enquiry.companyName,
        customerPhone: enquiry.phone,
        customerEmail: enquiry.email,
        customerCity: enquiry.city,
        status: "DRAFT",
        validUntil,
        gstRate: settings?.defaultGstRate ?? 18,
        notes: "",
        lines: {
          create:
            enquiry.items.length > 0
              ? enquiry.items.map((item, idx) => ({
                  variantId: item.variantId,
                  sku:
                    item.variant?.printedCode ||
                    item.variant?.sku ||
                    "CUSTOM",
                  description: `${item.product.name}${
                    item.note ? ` (${item.note})` : ""
                  }`,
                  qty: item.qty,
                  unitPrice: 0,
                  order: idx + 1,
                }))
              : [
                  {
                    sku: "CUSTOM",
                    description: enquiry.message.slice(0, 180) || "Custom Enquiry Item",
                    qty: 1,
                    unitPrice: 0,
                    order: 1,
                  },
                ],
        },
      },
    });

    await tx.enquiry.update({
      where: { id: enquiry.id },
      data: { status: "IN_REVIEW" },
    });

    return q;
  });

  await recordAuditLog({
    userId: admin.id,
    action: "CONVERT_ENQUIRY_TO_QUOTATION",
    entityType: "Quotation",
    entityId: quotation.id,
    summary: `Converted enquiry ${enquiry.ref} into draft quotation ${quotation.ref}`,
  });

  return NextResponse.json({ quotationId: quotation.id, ref: quotation.ref }, { status: 201 });
}
