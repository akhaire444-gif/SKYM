import { prisma } from "@skym/db";
import { ProductsTableClient, type AdminProductRow } from "@/components/admin/ProductsTableClient";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const initialVerifyOnly = sp.verify === "1";

  const [products, allVariants] = await Promise.all([
    prisma.product.findMany({
      include: {
        category: true,
        series: true,
        variants: { select: { sku: true, printedCode: true, needsVerification: true, codeIsGenerated: true } },
      },
      orderBy: [{ sourcePage: "asc" }, { name: "asc" }],
    }),
    prisma.variant.findMany({
      select: { productId: true, sku: true, printedCode: true, codeIsGenerated: true },
    }),
  ]);

  // Detect duplicate printed codes / non-generated SKUs across DB
  const skuCount = new Map<string, number>();
  for (const v of allVariants) {
    if (v.codeIsGenerated && !v.printedCode) continue;
    const code = (v.printedCode || v.sku).trim().toUpperCase();
    skuCount.set(code, (skuCount.get(code) ?? 0) + 1);
  }

  const rows: AdminProductRow[] = products.map((p) => {
    const flaggedCount = p.variants.filter((v) => v.needsVerification).length;
    const hasDuplicateSku = p.variants.some((v) => {
      if (v.codeIsGenerated && !v.printedCode) return false;
      const code = (v.printedCode || v.sku).trim().toUpperCase();
      return (skuCount.get(code) ?? 0) > 1;
    });

    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      sourcePage: p.sourcePage,
      status: p.status,
      warrantyBadge: p.warrantyBadge,
      categoryName: p.category.name,
      seriesCode: p.series?.code ?? null,
      variantCount: p.variants.length,
      flaggedCount,
      hasDuplicateSku,
    };
  });

  return <ProductsTableClient products={rows} initialVerifyOnly={initialVerifyOnly} />;
}
