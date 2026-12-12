import type { MetadataRoute } from "next";
import { getServerApi } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const api = await getServerApi();

  const data = await api.get("/api/v1/public/sitemap").catch(() => ({
    categories: [],
    products: [],
  }));

  const staticRoutes = [
    "",
    "/products",
    "/load-selector",
    "/custom-development",
    "/quote",
    "/about",
    "/contact",
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
  }));

  const categoryRoutes = data.categories.map((c) => ({
    url: `${baseUrl}/categories/${c.slug}`,
    lastModified: new Date(c.updatedAt),
  }));

  const productRoutes = data.products.map((p) => ({
    url: `${baseUrl}/products/${p.slug}`,
    lastModified: new Date(p.updatedAt),
  }));

  return [...staticRoutes, ...categoryRoutes, ...productRoutes];
}
