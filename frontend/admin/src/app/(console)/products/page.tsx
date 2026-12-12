import { getServerApi } from "@/lib/api";
import { ProductsTableClient } from "@/components/admin/ProductsTableClient";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const initialVerifyOnly = sp.verify === "1";

  const api = await getServerApi();
  const res = await api.get("/api/v1/admin/products", {
    query: { page: 1, pageSize: 200 },
  });

  return <ProductsTableClient products={res.items} initialVerifyOnly={initialVerifyOnly} />;
}
