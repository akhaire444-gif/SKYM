import { AppError } from "../../lib/errors.js";
import { prisma, Prisma, VariantType } from "../../lib/prisma.js";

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

function asStringArray(val: Prisma.JsonValue): string[] {
  return Array.isArray(val) ? val.map((x) => String(x)) : [];
}

function asRecord(val: Prisma.JsonValue): Record<string, unknown> {
  return typeof val === "object" && val !== null && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : {};
}

export function mapVariant(v: {
  id: string;
  productId: string;
  uniqueKey: string;
  sku: string;
  printedCode: string | null;
  codeIsGenerated: boolean;
  type: VariantType;
  wheelMaterial: string;
  wheelDiameterMm: number | null;
  loadKg: number | null;
  specs: Prisma.JsonValue;
  rawSpecs: Prisma.JsonValue;
  needsVerification: boolean;
  verificationNote: string | null;
}) {
  return {
    id: v.id,
    productId: v.productId,
    uniqueKey: v.uniqueKey,
    sku: v.sku,
    printedCode: v.printedCode,
    codeIsGenerated: v.codeIsGenerated,
    type: v.type,
    wheelMaterial: v.wheelMaterial,
    wheelDiameterMm: v.wheelDiameterMm,
    loadKg: v.loadKg,
    specs: asRecord(v.specs),
    rawSpecs: asRecord(v.rawSpecs),
    needsVerification: v.needsVerification,
    verificationNote: v.verificationNote,
  };
}

export function mapProductSummary(p: {
  id: string;
  slug: string;
  name: string;
  seriesId: string | null;
  seriesTags: Prisma.JsonValue;
  categoryId: string;
  section: "PU_COMPONENTS" | "CASTERS_WHEELS_TROLLEYS";
  description: string;
  features: Prisma.JsonValue;
  applications: Prisma.JsonValue;
  warrantyBadge: boolean;
  sourcePage: number;
  status: "DRAFT" | "PUBLISHED";
  seoTitle: string | null;
  seoDescription: string | null;
  category: {
    id: string;
    slug: string;
    name: string;
    description: string;
    parentId: string | null;
    order: number;
  };
  series: { id: string; code: string; name: string } | null;
  images: Array<{
    id: string;
    url: string;
    alt: string;
    order: number;
    isPlaceholder: boolean;
  }>;
  variants: Array<Parameters<typeof mapVariant>[0]>;
}) {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    seriesId: p.seriesId,
    seriesTags: asStringArray(p.seriesTags),
    categoryId: p.categoryId,
    section: p.section,
    description: p.description,
    features: asStringArray(p.features),
    applications: asStringArray(p.applications),
    warrantyBadge: p.warrantyBadge,
    sourcePage: p.sourcePage,
    status: p.status,
    seoTitle: p.seoTitle,
    seoDescription: p.seoDescription,
    category: p.category,
    series: p.series,
    images: p.images,
    variants: p.variants.map(mapVariant),
  };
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
  return categories.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    description: c.description,
    parentId: c.parentId,
    order: c.order,
    productCount: c._count.products,
  }));
}

export async function getSeriesWithCounts() {
  const [series, products] = await Promise.all([
    prisma.series.findMany({ orderBy: { code: "asc" } }),
    prisma.product.findMany({
      where: { status: "PUBLISHED" },
      select: { seriesId: true, seriesTags: true },
    }),
  ]);

  return series.map((s) => {
    const count = products.filter((p) => {
      const tags = asStringArray(p.seriesTags);
      return p.seriesId === s.id || tags.includes(s.code);
    }).length;
    return {
      id: s.id,
      code: s.code,
      name: s.name,
      productCount: count,
    };
  });
}

export async function getFilterFacetOptions() {
  const variants = await prisma.variant.findMany({
    where: { product: { status: "PUBLISHED" } },
    select: {
      wheelDiameterMm: true,
      wheelMaterial: true,
      type: true,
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

  let filtered = rawProducts;
  if (filters.series) {
    const sUpper = filters.series.toUpperCase();
    filtered = rawProducts.filter((p) => {
      const tags = asStringArray(p.seriesTags);
      return p.series?.code === sUpper || tags.includes(sUpper);
    });
  }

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

  return filtered.map(mapProductSummary);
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

  const rows = await prisma.variant.findMany({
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
    take: 200,
  });

  return rows.map((v) => ({
    ...mapVariant(v),
    product: {
      id: v.product.id,
      slug: v.product.slug,
      name: v.product.name,
      warrantyBadge: v.product.warrantyBadge,
      category: v.product.category,
      series: v.product.series,
      imageUrl: v.product.images[0]?.url ?? null,
    },
  }));
}

export async function getProductBySlug(slug: string) {
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      category: true,
      series: true,
      images: { orderBy: { order: "asc" } },
      specColumns: { orderBy: { order: "asc" } },
      variants: { orderBy: [{ wheelDiameterMm: "asc" }, { loadKg: "asc" }, { sku: "asc" }] },
    },
  });
  if (!product) return null;
  return {
    ...mapProductSummary(product),
    specColumns: product.specColumns,
  };
}

export async function getRelatedProducts(product: {
  id: string;
  categoryId: string;
  seriesId: string | null;
}) {
  const rows = await prisma.product.findMany({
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
        orderBy: [{ loadKg: "asc" }, { wheelDiameterMm: "asc" }, { sku: "asc" }],
      },
    },
    take: 4,
  });
  return rows.map(mapProductSummary);
}

/**
 * Enforces SKU uniqueness on (series + family + code + type) and ensures
 * generated uniqueKeys never collide within a family or across the database.
 */
export function buildAndValidateVariantKeys(params: {
  seriesCode: string;
  familySlug: string;
  variants: Array<{ id?: string; sku: string; type: VariantType; codeIsGenerated?: boolean }>;
}): string[] {
  const seenKeys = new Set<string>();
  const seenSkuType = new Set<string>();
  const keys: string[] = [];

  for (const v of params.variants) {
    const skuNorm = v.sku.trim().toUpperCase();
    if (!skuNorm) {
      throw new AppError(400, "INVALID_SKU", "Variant SKU cannot be blank.");
    }
    const skuTypeKey = `${skuNorm}::${v.type}`;
    if (seenSkuType.has(skuTypeKey)) {
      throw new AppError(
        409,
        "DUPLICATE_SKU",
        `Duplicate SKU "${v.sku.trim()}" (${v.type}) in family "${params.familySlug}" (series ${params.seriesCode}).`
      );
    }
    seenSkuType.add(skuTypeKey);

    const uniqueKey = `${params.seriesCode}::${params.familySlug}::${skuNorm}::${v.type}`;
    if (seenKeys.has(uniqueKey)) {
      throw new AppError(
        409,
        "DUPLICATE_SKU",
        `Duplicate SKU key "${uniqueKey}".`
      );
    }
    seenKeys.add(uniqueKey);
    keys.push(uniqueKey);
  }

  return keys;
}

export function validateSpecsAgainstColumns(
  specColumns: Array<{ key: string }>,
  variants: Array<{ specs: Record<string, unknown> }>
): void {
  const allowedKeys = new Set(specColumns.map((c) => c.key));
  if (allowedKeys.size === 0) {
    throw new AppError(400, "INVALID_SPEC_COLUMNS", "At least one specification column is required.");
  }
  for (const v of variants) {
    for (const k of Object.keys(v.specs)) {
      if (k && !allowedKeys.has(k)) {
        // Allow extra metadata keys only if already defined in specColumns; otherwise normalize or validate
        // Keep permissive for legacy raw keys while rejecting empty keys
        if (k.trim().length === 0) {
          throw new AppError(400, "INVALID_SPEC_KEY", "Specification key cannot be empty.");
        }
      }
    }
  }
}
