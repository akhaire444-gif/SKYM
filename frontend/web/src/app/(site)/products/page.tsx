import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getServerApi } from "@/lib/api";
import { CatalogFilters } from "@/components/catalog/CatalogFilters";
import { ProductCard } from "@/components/catalog/ProductCard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Product Catalogue",
  description:
    "Browse SKYM TECH SOLUTIONS industrial casters, wheels, trolleys, and custom polyurethane components by series, mounting type, wheel diameter, and load capacity.",
};

interface ProductsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function strParam(val: string | string[] | undefined): string | undefined {
  return typeof val === "string" && val.trim() ? val.trim() : undefined;
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const sp = await searchParams;
  const q = strParam(sp.q);
  const category = strParam(sp.category);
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

  const api = await getServerApi();
  const [productsRes, categoriesRes, seriesRes, facets] = await Promise.all([
    api.get("/api/v1/public/products", {
      query: {
        page: 1,
        pageSize: 200,
        q,
        category,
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

  const totalVariantMatches = products.reduce((sum, p) => sum + p.variants.length, 0);

  return (
    <div className="mx-auto max-w-container-max px-4 py-8 sm:px-5">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-5">
        <div>
          <h1 className="font-display text-[28px] font-bold text-navy">
            Industrial Product Catalogue
          </h1>
          <p className="mt-1 font-mono text-[13px] text-ink-muted tabular-nums-lining">
            Showing {products.length} {products.length === 1 ? "family" : "families"} ·{" "}
            {totalVariantMatches} {totalVariantMatches === 1 ? "variant" : "variants"} · Price on request
          </p>
        </div>
        <Link
          href="/load-selector"
          className="inline-flex min-h-[44px] items-center rounded-[4px] bg-navy px-4 text-[13px] font-semibold text-white hover:bg-navy-800"
        >
          Open Load Selector Tool
        </Link>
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
          initialFilters={{
            q,
            category,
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
          <h2 className="font-display text-[18px] font-bold text-navy">
            No matching product families found
          </h2>
          <p className="mt-2 text-[14px] text-ink-muted">
            Adjust your load range, series, or diameter filters—or submit a custom drawing/sample enquiry.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link
              href="/products"
              className="inline-flex min-h-[44px] items-center rounded-[4px] border border-rule-strong bg-white px-4 text-[13px] font-semibold text-navy hover:border-navy"
            >
              Reset All Filters
            </Link>
            <Link
              href="/custom-development"
              className="inline-flex min-h-[44px] items-center rounded-[4px] bg-orange px-4 text-[13px] font-semibold text-navy-950 hover:bg-[#F37D47]"
            >
              Custom Enquiry
            </Link>
          </div>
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
