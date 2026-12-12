import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@skym/db";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@skym/db";
import { recordAuditLog } from "@skym/db";
import { ProductUpsertSchema } from "@skym/catalogue";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const products = await prisma.product.findMany({
    include: {
      category: true,
      series: true,
      _count: { select: { variants: true } },
    },
    orderBy: [{ sourcePage: "asc" }, { name: "asc" }],
  });

  return NextResponse.json({ products });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const parsed = ProductUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const existingSlug = await prisma.product.findUnique({ where: { slug: data.slug } });
  if (existingSlug) {
    return NextResponse.json({ error: "Product slug already exists." }, { status: 409 });
  }

  let seriesCode = "CUSTOM";
  if (data.seriesId) {
    const s = await prisma.series.findUnique({ where: { id: data.seriesId } });
    if (s) seriesCode = s.code;
  }

  const created = await prisma.product.create({
    data: {
      name: data.name.trim(),
      slug: data.slug.trim(),
      categoryId: data.categoryId,
      seriesId: data.seriesId || null,
      seriesTags: data.seriesTags,
      section: data.section,
      description: data.description.trim(),
      features: data.features,
      applications: data.applications,
      warrantyBadge: data.warrantyBadge,
      sourcePage: data.sourcePage,
      status: data.status,
      seoTitle: data.seoTitle?.trim() || null,
      seoDescription: data.seoDescription?.trim() || null,
      images: {
        create: data.images.map((im) => ({
          url: im.url,
          alt: im.alt,
          order: im.order,
          isPlaceholder: im.isPlaceholder,
        })),
      },
      specColumns: {
        create: data.specColumns.map((col) => ({
          key: col.key,
          label: col.label,
          unit: col.unit,
          order: col.order,
        })),
      },
      variants: {
        create: data.variants.map((v, idx) => ({
          uniqueKey: `${seriesCode}::${data.slug}::${v.sku}::${idx}`,
          sku: v.sku.trim(),
          printedCode: v.printedCode?.trim() || null,
          codeIsGenerated: v.codeIsGenerated,
          type: v.type,
          wheelMaterial: v.wheelMaterial.trim(),
          wheelDiameterMm: v.wheelDiameterMm ?? null,
          loadKg: v.loadKg ?? null,
          specs: v.specs as Prisma.InputJsonValue,
          rawSpecs: (Object.keys(v.rawSpecs).length > 0 ? v.rawSpecs : v.specs) as Prisma.InputJsonValue,
          needsVerification: v.needsVerification,
          verificationNote: v.verificationNote?.trim() || null,
        })),
      },
    },
  });

  await recordAuditLog({
    userId: admin.id,
    action: "CREATE_PRODUCT",
    entityType: "Product",
    entityId: created.id,
    summary: `Created product family ${created.name} (${created.slug})`,
  });

  return NextResponse.json({ id: created.id, slug: created.slug }, { status: 201 });
}
