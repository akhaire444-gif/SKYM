import { getServerApi } from "@/lib/api";
import { CategoriesSeriesClient } from "@/components/admin/CategoriesSeriesClient";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const api = await getServerApi();
  const { categories, series: seriesList } = await api.get("/api/v1/admin/categories");

  return (
    <CategoriesSeriesClient
      categories={categories.map((c) => ({
        id: c.id,
        slug: c.slug,
        name: c.name,
        description: c.description,
        order: c.order,
        productCount: c.productCount ?? 0,
      }))}
      seriesList={seriesList.map((s) => ({
        id: s.id,
        code: s.code,
        name: s.name,
        productCount: s.productCount ?? 0,
      }))}
    />
  );
}
