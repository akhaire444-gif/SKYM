import { notFound } from "next/navigation";
import { getServerApi } from "@/lib/api";
import { ProductEditorClient, type EditorVariant } from "@/components/admin/ProductEditorClient";

export const dynamic = "force-dynamic";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const api = await getServerApi();
  const res = await api
    .get("/api/v1/admin/products/{id}", { params: { id } })
    .catch(() => null);

  if (!res?.product) notFound();
  const { product, categories, series: seriesList, duplicateCodes } = res;

  const dupSet = new Set(duplicateCodes.map((c) => c.toUpperCase()));
  const duplicateWarnings: string[] = [];
  for (const v of product.variants) {
    if (v.codeIsGenerated && !v.printedCode) continue;
    const code = (v.printedCode || v.sku).trim().toUpperCase();
    if (dupSet.has(code)) {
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
        seriesTags: product.seriesTags,
        section: product.section,
        description: product.description,
        features: product.features,
        applications: product.applications,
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
          specs: v.specs,
          rawSpecs: v.rawSpecs,
        })),
      }}
      categories={categories}
      seriesList={seriesList}
      duplicateWarnings={Array.from(new Set(duplicateWarnings))}
    />
  );
}
