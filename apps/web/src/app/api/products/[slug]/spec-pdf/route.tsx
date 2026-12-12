import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { COMPANY_DEFAULTS } from "@skym/catalogue";
import { getProductBySlug, getCompanySettings } from "@skym/catalogue/queries";
import { buildSpecSheetPdfDocument } from "@skym/pdf";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const [product, settings] = await Promise.all([
    getProductBySlug(slug),
    getCompanySettings(),
  ]);

  if (!product || product.status !== "PUBLISHED") {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const pdfDoc = buildSpecSheetPdfDocument({
    product: {
      name: product.name,
      slug: product.slug,
      section: product.section,
      description: product.description,
      warrantyBadge: product.warrantyBadge,
      sourcePage: product.sourcePage,
      category: { name: product.category.name },
      series: product.series ? { name: product.series.name } : null,
      features: Array.isArray(product.features) ? (product.features as string[]) : [],
      applications: Array.isArray(product.applications)
        ? (product.applications as string[])
        : [],
      specColumns: product.specColumns,
      variants: product.variants.map((v) => ({
        id: v.id,
        specs: (v.specs ?? {}) as Record<string, unknown>,
      })),
    },
    settings: {
      companyName: settings?.companyName || COMPANY_DEFAULTS.name,
      address: settings?.address || COMPANY_DEFAULTS.address,
      puMobile: settings?.puMobile || COMPANY_DEFAULTS.puMobile,
      castersMobile: settings?.castersMobile || COMPANY_DEFAULTS.castersMobile,
    },
  });

  const buffer = await renderToBuffer(pdfDoc);
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${product.slug}-spec-sheet.pdf"`,
    },
  });
}
