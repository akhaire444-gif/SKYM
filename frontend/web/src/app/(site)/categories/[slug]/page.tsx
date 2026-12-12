import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getServerApi } from "@/lib/api";
import { CatalogFilters } from "@/components/catalog/CatalogFilters";
import { ProductCard } from "@/components/catalog/ProductCard";
import { COMPANY_DEFAULTS } from "@/lib/formatters";

export const dynamic = "force-dynamic";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function strParam(val: string | string[] | undefined): string | undefined {
  return typeof val === "string" && val.trim() ? val.trim() : undefined;
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const api = await getServerApi();
  const catRes = await api
    .get("/api/v1/public/categories/{slug}", { params: { slug } })
    .catch(() => null);
  const category = catRes?.category;
  if (!category) return { title: "Category Not Found" };
  return {
    title: category.name,
    description: category.description,
  };
}

export default async function CategoryPage({ params, searchParams }: CategoryPageProps) {
  const { slug } = await params;
  const sp = await searchParams;
  const api = await getServerApi();

  const catRes = await api
    .get("/api/v1/public/categories/{slug}", { params: { slug } })
    .catch(() => null);
  const category = catRes?.category;
  if (!category) notFound();

  const q = strParam(sp.q);
  const series = strParam(sp.series);
  const type = strParam(sp.type);
  const diameter = strParam(sp.diameter);
  const material = strParam(sp.material);
  const sort = strParam(sp.sort) as
    | "featured"
    | "load_desc"
    | "load_asc"
    | "name_asc"
    | undefined;
  const loadMin = strParam(sp.loadMin) ? Number(strParam(sp.loadMin)) : undefined;
  const loadMax = strParam(sp.loadMax) ? Number(strParam(sp.loadMax)) : undefined;

  const [productsRes, categoriesRes, seriesRes, facets] = await Promise.all([
    api.get("/api/v1/public/products", {
      query: {
        page: 1,
        pageSize: 200,
        category: slug,
        q,
        series,
        type,
        diameter,
        loadMin: Number.isFinite(loadMin) ? loadMin : undefined,
        loadMax: Number.isFinite(loadMax) ? loadMax : undefined,
        material,
        sort,
      },
    }),
    api.get("/api/v1/public/categories"),
    api.get("/api/v1/public/series"),
    api.get("/api/v1/public/filters"),
  ]);

  const products = productsRes.items;
  const categories = categoriesRes.items;
  const seriesList = seriesRes.items.map((s) => ({
    code: s.code,
    name: s.name,
    productCount: s.productCount ?? 0,
  }));

  return (
    <div className="mx-auto max-w-container-max px-4 py-8 sm:px-5">
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-2 text-[12px] text-ink-muted">
        <Link href="/" className="hover:text-navy">
          Home
        </Link>
        <span>/</span>
        <Link href="/products" className="hover:text-navy">
          Products
        </Link>
        <span>/</span>
        <span className="font-medium text-navy">{category.name}</span>
      </nav>

      <div className="border-b border-rule pb-5">
        <h1 className="font-display text-[28px] font-bold text-navy">{category.name}</h1>
        <p className="mt-1.5 max-w-[72ch] text-[14px] text-ink-muted">
          {category.description}
        </p>
        {slug === "polyurethane-components" ? (
          <div className="mt-4 rounded-[4px] border border-navy/20 bg-[#E8F0FE]/60 px-4 py-2.5 text-[13px] text-navy">
            <strong>Disclaimer:</strong> {COMPANY_DEFAULTS.puDisclaimer}
          </div>
        ) : null}
      </div>

      <div className="mt-6">
        <CatalogFilters
          categories={categories.map((c) => ({
            slug: c.slug,
            name: c.name,
            count: c.productCount ?? 0,
          }))}
          seriesList={seriesList}
          diameters={facets.diameters}
          materials={facets.materials}
          types={facets.types}
          totalResults={products.length}
          lockCategorySlug={slug}
          initialFilters={{
            q,
            series,
            type,
            diameter,
            material,
            loadMin: strParam(sp.loadMin),
            loadMax: strParam(sp.loadMax),
            sort,
          }}
        />
      </div>

      {products.length === 0 ? (
        <div className="mt-8 rounded-[4px] border border-rule bg-white p-10 text-center">
          <p className="text-[14px] text-ink-muted">
            No products in this category match the selected filters.
          </p>
          <Link
            href={`/categories/${slug}`}
            className="mt-4 inline-flex min-h-[44px] items-center rounded-[4px] bg-navy px-4 text-[13px] font-semibold text-white"
          >
            Clear Filters
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
