import { Prisma, VariantType } from "@skym/db";
import { prisma } from "@skym/db";

export interface ProductFilterParams {
  q?: string;
  category?: string;
  series?: string;
  type?: string;
  diameter?: string;
  loadMin?: number;
  loadMax?: number;
  material?: string;
  sort?: "featured" | "load_desc" | "load_asc" | "name_asc";
}

export async function getCompanySettings() {
  const existing = await prisma.companySettings.findUnique({
    where: { singletonKey: "default" },
  });
  return existing;
}

export async function getCategoriesWithCounts() {
  const categories = await prisma.category.findMany({
    orderBy: { order: "asc" },
    include: {
      _count: {
        select: {
          products: { where: { status: "PUBLISHED" } },
        },
      },
    },
  });
  return categories;
}

export async function getSeriesWithCounts() {
  const series = await prisma.series.findMany({
    orderBy: { code: "asc" },
  });
  const products = await prisma.product.findMany({
    where: { status: "PUBLISHED" },
    select: { seriesId: true, seriesTags: true },
  });

  return series.map((s) => {
    const count = products.filter((p) => {
      const tags = Array.isArray(p.seriesTags) ? (p.seriesTags as string[]) : [];
      return p.seriesId === s.id || tags.includes(s.code);
    }).length;
    return { ...s, productCount: count };
  });
}

export async function getFilterFacetOptions() {
  const variants = await prisma.variant.findMany({
    where: { product: { status: "PUBLISHED" } },
    select: {
      wheelDiameterMm: true,
      wheelMaterial: true,
      type: true,
      loadKg: true,
    },
  });

  const diameters = Array.from(
    new Set(variants.map((v) => v.wheelDiameterMm).filter((d): d is number => d !== null))
  ).sort((a, b) => a - b);

  const materials = Array.from(
    new Set(variants.map((v) => v.wheelMaterial).filter((m) => m.trim().length > 0))
  ).sort((a, b) => a.localeCompare(b));

  const types = Array.from(new Set(variants.map((v) => v.type)));

  return { diameters, materials, types };
}

export async function queryPublishedProducts(filters: ProductFilterParams) {
  const where: Prisma.ProductWhereInput = {
    status: "PUBLISHED",
  };

  if (filters.category) {
    where.category = { slug: filters.category };
  }

  const variantWhere: Prisma.VariantWhereInput = {};
  let hasVariantFilter = false;

  if (filters.type && filters.type in VariantType) {
    variantWhere.type = filters.type as VariantType;
    hasVariantFilter = true;
  }

  if (filters.diameter) {
    const dia = Number(filters.diameter);
    if (Number.isFinite(dia) && dia > 0) {
      variantWhere.wheelDiameterMm = dia;
      hasVariantFilter = true;
    }
  }

  if (filters.loadMin !== undefined || filters.loadMax !== undefined) {
    variantWhere.loadKg = {};
    if (filters.loadMin !== undefined && Number.isFinite(filters.loadMin)) {
      variantWhere.loadKg.gte = filters.loadMin;
    }
    if (filters.loadMax !== undefined && Number.isFinite(filters.loadMax)) {
      variantWhere.loadKg.lte = filters.loadMax;
    }
    hasVariantFilter = true;
  }

  if (filters.material) {
    variantWhere.wheelMaterial = { contains: filters.material };
    hasVariantFilter = true;
  }

  if (hasVariantFilter) {
    where.variants = { some: variantWhere };
  }

  if (filters.q && filters.q.trim().length > 0) {
    const q = filters.q.trim();
    where.OR = [
      { name: { contains: q } },
      { description: { contains: q } },
      { variants: { some: { sku: { contains: q } } } },
      { variants: { some: { printedCode: { contains: q } } } },
    ];
  }

  const rawProducts = await prisma.product.findMany({
    where,
    include: {
      category: true,
      series: true,
      images: { orderBy: { order: "asc" } },
      variants: {
        orderBy: [{ loadKg: "asc" }, { wheelDiameterMm: "asc" }, { sku: "asc" }],
      },
    },
    orderBy: [{ sourcePage: "asc" }, { name: "asc" }],
  });

  // Series filter includes both primary seriesId and dual-tagged FY | ML families
  let filtered = rawProducts;
  if (filters.series) {
    const sUpper = filters.series.toUpperCase();
    filtered = rawProducts.filter((p) => {
      const tags = Array.isArray(p.seriesTags) ? (p.seriesTags as string[]) : [];
      return p.series?.code === sUpper || tags.includes(sUpper);
    });
  }

  // Sort
  if (filters.sort === "name_asc") {
    filtered.sort((a, b) => a.name.localeCompare(b.name));
  } else if (filters.sort === "load_desc" || filters.sort === "load_asc") {
    const getMaxLoad = (p: (typeof filtered)[number]) =>
      Math.max(0, ...p.variants.map((v) => v.loadKg ?? 0));
    const getMinLoad = (p: (typeof filtered)[number]) => {
      const loads = p.variants.map((v) => v.loadKg).filter((x): x is number => x !== null);
      return loads.length > 0 ? Math.min(...loads) : Number.MAX_SAFE_INTEGER;
    };
    filtered.sort((a, b) =>
      filters.sort === "load_desc"
        ? getMaxLoad(b) - getMaxLoad(a)
        : getMinLoad(a) - getMinLoad(b)
    );
  }

  return filtered;
}

export async function queryMatchingVariantsForLoad(params: {
  requiredLoadKg?: number;
  wheelDiameterMm?: number;
}) {
  const where: Prisma.VariantWhereInput = {
    product: { status: "PUBLISHED" },
  };
  if (params.requiredLoadKg && params.requiredLoadKg > 0) {
    where.loadKg = { gte: params.requiredLoadKg };
  }
  if (params.wheelDiameterMm && params.wheelDiameterMm > 0) {
    where.wheelDiameterMm = params.wheelDiameterMm;
  }

  return prisma.variant.findMany({
    where,
    include: {
      product: {
        include: {
          category: true,
          series: true,
          images: { orderBy: { order: "asc" }, take: 1 },
        },
      },
    },
    orderBy: [{ loadKg: "asc" }, { wheelDiameterMm: "asc" }],
    take: 100,
  });
}

export async function getProductBySlug(slug: string) {
  return prisma.product.findUnique({
    where: { slug },
    include: {
      category: true,
      series: true,
      images: { orderBy: { order: "asc" } },
      specColumns: { orderBy: { order: "asc" } },
      variants: { orderBy: [{ wheelDiameterMm: "asc" }, { loadKg: "asc" }, { sku: "asc" }] },
    },
  });
}

export async function getRelatedProducts(product: {
  id: string;
  categoryId: string;
  seriesId: string | null;
}) {
  return prisma.product.findMany({
    where: {
      status: "PUBLISHED",
      id: { not: product.id },
      OR: [
        ...(product.seriesId ? [{ seriesId: product.seriesId }] : []),
        { categoryId: product.categoryId },
      ],
    },
    include: {
      category: true,
      series: true,
      images: { orderBy: { order: "asc" }, take: 1 },
      variants: {
        select: {
          loadKg: true,
          wheelDiameterMm: true,
          type: true,
          printedCode: true,
          sku: true,
        },
      },
    },
    take: 4,
  });
}
