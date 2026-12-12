import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { auth } from "@/lib/auth";
import { prisma } from "@skym/db";
import { getCompanySettings } from "@skym/catalogue/queries";
import { COMPANY_DEFAULTS } from "@skym/catalogue";
import { buildQuotationPdfDocument } from "@skym/pdf";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const [quotation, settings] = await Promise.all([
    prisma.quotation.findUnique({
      where: { id },
      include: {
        enquiry: true,
        lines: { orderBy: { order: "asc" } },
      },
    }),
    getCompanySettings(),
  ]);

  if (!quotation) {
    return NextResponse.json({ error: "Quotation not found" }, { status: 404 });
  }

  const isOwnerCustomer =
    session.user.role === "CUSTOMER" &&
    quotation.status === "SENT" &&
    (quotation.enquiry?.userId === session.user.id ||
      (quotation.customerEmail &&
        quotation.customerEmail.toLowerCase() === session.user.email?.toLowerCase()));

  if (!isOwnerCustomer) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const doc = buildQuotationPdfDocument({
    ref: quotation.ref,
    status: quotation.status,
    createdAt: quotation.createdAt,
    validUntil: quotation.validUntil,
    gstRate: quotation.gstRate,
    notes: quotation.notes,
    customerName: quotation.customerName,
    customerCompany: quotation.customerCompany,
    customerPhone: quotation.customerPhone,
    customerEmail: quotation.customerEmail,
    customerCity: quotation.customerCity,
    lines: quotation.lines,
    settings: {
      companyName: settings?.companyName || COMPANY_DEFAULTS.name,
      subtitle: settings?.subtitle || COMPANY_DEFAULTS.subtitle,
      address: settings?.address || COMPANY_DEFAULTS.address,
      puMobile: settings?.puMobile || COMPANY_DEFAULTS.puMobile,
      castersMobile: settings?.castersMobile || COMPANY_DEFAULTS.castersMobile,
      email: settings?.email || "",
      gstin: settings?.gstin || "",
      quotationTerms: settings?.quotationTerms || "",
    },
  });

  const buffer = await renderToBuffer(doc);
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${quotation.ref}.pdf"`,
    },
  });
}
