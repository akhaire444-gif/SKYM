import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@skym/db";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@skym/db";
import { recordAuditLog } from "@skym/db";
import { ProductUpsertSchema } from "@skym/catalogue";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await context.params;
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = ProductUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  if (data.slug !== existing.slug) {
    const clash = await prisma.product.findUnique({ where: { slug: data.slug } });
    if (clash) {
      return NextResponse.json({ error: "Slug already in use" }, { status: 409 });
    }
  }

  let seriesCode = "CUSTOM";
  if (data.seriesId) {
    const s = await prisma.series.findUnique({ where: { id: data.seriesId } });
    if (s) seriesCode = s.code;
  }

  await prisma.$transaction(async (tx) => {
    await tx.product.update({
      where: { id },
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
      },
    });

    await tx.productImage.deleteMany({ where: { productId: id } });
    if (data.images.length > 0) {
      await tx.productImage.createMany({
        data: data.images.map((im) => ({
          productId: id,
          url: im.url,
          alt: im.alt,
          order: im.order,
          isPlaceholder: im.isPlaceholder,
        })),
      });
    }

    await tx.specColumn.deleteMany({ where: { productId: id } });
    await tx.specColumn.createMany({
      data: data.specColumns.map((col) => ({
        productId: id,
        key: col.key,
        label: col.label,
        unit: col.unit,
        order: col.order,
      })),
    });

    const keepIds = new Set<string>();
    const existingVariants = await tx.variant.findMany({
      where: { productId: id },
      select: { id: true, uniqueKey: true },
    });
    const existingIdSet = new Set(existingVariants.map((v) => v.id));

    for (let idx = 0; idx < data.variants.length; idx++) {
      const v = data.variants[idx];
      const uniqueKey = `${seriesCode}::${data.slug}::${v.sku.trim()}::${idx}`;
      if (v.id && existingIdSet.has(v.id)) {
        keepIds.add(v.id);
        await tx.variant.update({
          where: { id: v.id },
          data: {
            sku: v.sku.trim(),
            printedCode: v.printedCode?.trim() || null,
            codeIsGenerated: v.codeIsGenerated,
            type: v.type,
            wheelMaterial: v.wheelMaterial.trim(),
            wheelDiameterMm: v.wheelDiameterMm ?? null,
            loadKg: v.loadKg ?? null,
            specs: v.specs as Prisma.InputJsonValue,
            rawSpecs: (Object.keys(v.rawSpecs).length > 0
              ? v.rawSpecs
              : v.specs) as Prisma.InputJsonValue,
            needsVerification: v.needsVerification,
            verificationNote: v.verificationNote?.trim() || null,
          },
        });
      } else {
        const createdV = await tx.variant.create({
          data: {
            productId: id,
            uniqueKey,
            sku: v.sku.trim(),
            printedCode: v.printedCode?.trim() || null,
            codeIsGenerated: v.codeIsGenerated,
            type: v.type,
            wheelMaterial: v.wheelMaterial.trim(),
            wheelDiameterMm: v.wheelDiameterMm ?? null,
            loadKg: v.loadKg ?? null,
            specs: v.specs as Prisma.InputJsonValue,
            rawSpecs: (Object.keys(v.rawSpecs).length > 0
              ? v.rawSpecs
              : v.specs) as Prisma.InputJsonValue,
            needsVerification: v.needsVerification,
            verificationNote: v.verificationNote?.trim() || null,
          },
        });
        keepIds.add(createdV.id);
      }
    }

    const toDelete = existingVariants
      .filter((ev) => !keepIds.has(ev.id))
      .map((ev) => ev.id);
    if (toDelete.length > 0) {
      await tx.variant.deleteMany({ where: { id: { in: toDelete } } });
    }
  });

  await recordAuditLog({
    userId: admin.id,
    action: "UPDATE_PRODUCT",
    entityType: "Product",
    entityId: id,
    summary: `Updated product family ${data.name} (${data.variants.length} variants)`,
  });

  return NextResponse.json({ ok: true, id });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await context.params;
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  await prisma.product.delete({ where: { id } });
  await recordAuditLog({
    userId: admin.id,
    action: "DELETE_PRODUCT",
    entityType: "Product",
    entityId: id,
    summary: `Deleted product family ${existing.name}`,
  });

  return NextResponse.json({ ok: true });
}
