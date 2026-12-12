import { prisma } from "@skym/db";
import { CategoriesSeriesClient } from "@/components/admin/CategoriesSeriesClient";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const [categories, seriesList] = await Promise.all([
    prisma.category.findMany({
      orderBy: { order: "asc" },
      include: { _count: { select: { products: true } } },
    }),
    prisma.series.findMany({
      orderBy: { code: "asc" },
      include: { _count: { select: { products: true } } },
    }),
  ]);

  return (
    <CategoriesSeriesClient
      categories={categories.map((c) => ({
        id: c.id,
        slug: c.slug,
        name: c.name,
        description: c.description,
        order: c.order,
        productCount: c._count.products,
      }))}
      seriesList={seriesList.map((s) => ({
        id: s.id,
        code: s.code,
        name: s.name,
        productCount: s._count.products,
      }))}
    />
  );
}
