import { notFound } from "next/navigation";
import { prisma } from "@skym/db";
import { ProductEditorClient, type EditorVariant } from "@/components/admin/ProductEditorClient";

export const dynamic = "force-dynamic";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [product, categories, seriesList, allVariants] = await Promise.all([
    prisma.product.findUnique({
      where: { id },
      include: {
        images: { orderBy: { order: "asc" } },
        specColumns: { orderBy: { order: "asc" } },
        variants: { orderBy: [{ wheelDiameterMm: "asc" }, { sku: "asc" }] },
      },
    }),
    prisma.category.findMany({ orderBy: { order: "asc" } }),
    prisma.series.findMany({ orderBy: { code: "asc" } }),
    prisma.variant.findMany({
      select: { productId: true, sku: true, printedCode: true, codeIsGenerated: true },
    }),
  ]);

  if (!product) notFound();

  const codeOwners = new Map<string, Set<string>>();
  for (const v of allVariants) {
    if (v.codeIsGenerated && !v.printedCode) continue;
    const code = (v.printedCode || v.sku).trim().toUpperCase();
    if (!codeOwners.has(code)) codeOwners.set(code, new Set());
    codeOwners.get(code)!.add(v.productId);
  }

  const duplicateWarnings: string[] = [];
  for (const v of product.variants) {
    if (v.codeIsGenerated && !v.printedCode) continue;
    const code = (v.printedCode || v.sku).trim().toUpperCase();
    const owners = codeOwners.get(code);
    if (owners && owners.size > 1) {
      duplicateWarnings.push(`Code ${code} also exists in another product family.`);
    }
  }

  return (
    <ProductEditorClient
      initialProduct={{
        id: product.id,
        name: product.name,
        slug: product.slug,
        categoryId: product.categoryId,
        seriesId: product.seriesId,
        seriesTags: Array.isArray(product.seriesTags) ? (product.seriesTags as string[]) : [],
        section: product.section,
        description: product.description,
        features: Array.isArray(product.features) ? (product.features as string[]) : [],
        applications: Array.isArray(product.applications)
          ? (product.applications as string[])
          : [],
        warrantyBadge: product.warrantyBadge,
        sourcePage: product.sourcePage,
        status: product.status,
        seoTitle: product.seoTitle ?? "",
        seoDescription: product.seoDescription ?? "",
        images: product.images.map((im) => ({
          url: im.url,
          alt: im.alt,
          order: im.order,
          isPlaceholder: im.isPlaceholder,
        })),
        specColumns: product.specColumns.map((col) => ({
          key: col.key,
          label: col.label,
          unit: col.unit,
          order: col.order,
        })),
        variants: product.variants.map((v) => ({
          id: v.id,
          sku: v.sku,
          printedCode: v.printedCode,
          codeIsGenerated: v.codeIsGenerated,
          type: v.type as EditorVariant["type"],
          wheelMaterial: v.wheelMaterial,
          wheelDiameterMm: v.wheelDiameterMm,
          loadKg: v.loadKg,
          needsVerification: v.needsVerification,
          verificationNote: v.verificationNote,
          specs: (v.specs ?? {}) as Record<string, unknown>,
          rawSpecs: (v.rawSpecs ?? {}) as Record<string, unknown>,
        })),
      }}
      categories={categories}
      seriesList={seriesList}
      duplicateWarnings={Array.from(new Set(duplicateWarnings))}
    />
  );
}
