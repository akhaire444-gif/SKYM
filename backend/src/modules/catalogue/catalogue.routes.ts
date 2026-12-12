import { renderToBuffer } from "@react-pdf/renderer";
import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { isDemoModeEnabled } from "../../config/env.js";
import { AppError, ErrorResponseSchema } from "../../lib/errors.js";
import { paginateSlice, PaginationQuerySchema } from "../../lib/pagination.js";
import { prisma } from "../../lib/prisma.js";
import { buildSpecSheetPdfDocument } from "../../pdf/spec-pdf.js";
import { ensureCsrfCookie } from "../../plugins/csrf.js";
import { CompanySettingsDtoSchema, getCompanySettingsDto } from "../settings/settings.service.js";
import {
  CategoryDtoSchema,
  ProductDetailDtoSchema,
  ProductSummaryDtoSchema,
  SeriesDtoSchema,
  VariantDtoSchema,
} from "./admin.schema.js";
import {
  getCategoriesWithCounts,
  getFilterFacetOptions,
  getProductBySlug,
  getRelatedProducts,
  getSeriesWithCounts,
  queryMatchingVariantsForLoad,
  queryPublishedProducts,
} from "./catalogue.repo.js";

const ProductListQuerySchema = PaginationQuerySchema.extend({
  q: z.string().optional(),
  category: z.string().optional(),
  series: z.string().optional(),
  type: z.string().optional(),
  diameter: z.string().optional(),
  loadMin: z.coerce.number().optional(),
  loadMax: z.coerce.number().optional(),
  material: z.string().optional(),
  sort: z.enum(["featured", "load_desc", "load_asc", "name_asc"]).optional().default("featured"),
});

export async function registerPublicCatalogueRoutes(app: FastifyInstance): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>();

  r.get(
    "/api/v1/public/health",
    {
      schema: {
        tags: ["Public"],
        summary: "Health check",
        response: { 200: z.object({ ok: z.literal(true) }) },
      },
    },
    async () => ({ ok: true as const })
  );

  r.get(
    "/api/v1/public/csrf",
    {
      schema: {
        tags: ["Public"],
        summary: "Ensure double-submit CSRF cookie and return token",
        response: { 200: z.object({ csrfToken: z.string() }) },
      },
    },
    async (req, reply) => {
      const csrfToken = ensureCsrfCookie(req, reply);
      return { csrfToken };
    }
  );

  r.get(
    "/api/v1/public/meta",
    {
      schema: {
        tags: ["Public"],
        summary: "Public runtime flags (demoMode) and company display settings",
        response: {
          200: z.object({
            demoMode: z.boolean(),
            company: CompanySettingsDtoSchema,
            publishedProductCount: z.number(),
            publishedVariantCount: z.number(),
          }),
        },
      },
    },
    async (req, reply) => {
      ensureCsrfCookie(req, reply);
      const [company, publishedProductCount, publishedVariantCount] = await Promise.all([
        getCompanySettingsDto(),
        prisma.product.count({ where: { status: "PUBLISHED" } }),
        prisma.variant.count({ where: { product: { status: "PUBLISHED" } } }),
      ]);
      return {
        demoMode: isDemoModeEnabled(),
        company,
        publishedProductCount,
        publishedVariantCount,
      };
    }
  );

  r.get(
    "/api/v1/public/categories",
    {
      schema: {
        tags: ["Public"],
        summary: "List product categories with published family counts",
        response: { 200: z.object({ items: z.array(CategoryDtoSchema) }) },
      },
    },
    async () => {
      const items = await getCategoriesWithCounts();
      return { items };
    }
  );

  r.get(
    "/api/v1/public/categories/:slug",
    {
      schema: {
        tags: ["Public"],
        summary: "Get single category by slug",
        params: z.object({ slug: z.string() }),
        response: {
          200: z.object({ category: CategoryDtoSchema }),
          404: ErrorResponseSchema,
        },
      },
    },
    async (req) => {
      const cat = await prisma.category.findUnique({
        where: { slug: req.params.slug },
        include: {
          _count: { select: { products: { where: { status: "PUBLISHED" } } } },
        },
      });
      if (!cat) {
        throw new AppError(404, "NOT_FOUND", "Category not found.");
      }
      return {
        category: {
          id: cat.id,
          slug: cat.slug,
          name: cat.name,
          description: cat.description,
          parentId: cat.parentId,
          order: cat.order,
          productCount: cat._count.products,
        },
      };
    }
  );

  r.get(
    "/api/v1/public/series",
    {
      schema: {
        tags: ["Public"],
        summary: "List caster series with published family counts",
        response: { 200: z.object({ items: z.array(SeriesDtoSchema) }) },
      },
    },
    async () => {
      const items = await getSeriesWithCounts();
      return { items };
    }
  );

  r.get(
    "/api/v1/public/filters",
    {
      schema: {
        tags: ["Public"],
        summary: "Get available filter facets across published variants",
        response: {
          200: z.object({
            diameters: z.array(z.number()),
            materials: z.array(z.string()),
            types: z.array(z.string()),
          }),
        },
      },
    },
    async () => getFilterFacetOptions()
  );

  r.get(
    "/api/v1/public/products",
    {
      schema: {
        tags: ["Public"],
        summary: "Query published product families with server-side filters and pagination",
        querystring: ProductListQuerySchema,
        response: {
          200: z.object({
            items: z.array(ProductSummaryDtoSchema),
            total: z.number(),
            page: z.number(),
            pageSize: z.number(),
          }),
        },
      },
    },
    async (req) => {
      const { page, pageSize, ...filters } = req.query;
      const all = await queryPublishedProducts(filters);
      return paginateSlice(all, page, pageSize);
    }
  );

  r.get(
    "/api/v1/public/products/:slug",
    {
      schema: {
        tags: ["Public"],
        summary: "Get published product detail by slug with related families",
        params: z.object({ slug: z.string() }),
        response: {
          200: z.object({
            product: ProductDetailDtoSchema,
            related: z.array(ProductSummaryDtoSchema),
          }),
          404: ErrorResponseSchema,
        },
      },
    },
    async (req) => {
      const product = await getProductBySlug(req.params.slug);
      if (!product || product.status !== "PUBLISHED") {
        throw new AppError(404, "NOT_FOUND", "Product not found.");
      }
      const related = await getRelatedProducts({
        id: product.id,
        categoryId: product.categoryId,
        seriesId: product.seriesId,
      });
      return { product, related };
    }
  );

  r.get(
    "/api/v1/public/products/:slug/spec-pdf",
    {
      schema: {
        tags: ["Public"],
        summary: "Download product specification sheet PDF",
        params: z.object({ slug: z.string() }),
        response: {
          200: z.unknown(),
          404: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      const [product, settings] = await Promise.all([
        getProductBySlug(req.params.slug),
        getCompanySettingsDto(),
      ]);

      if (!product || product.status !== "PUBLISHED") {
        throw new AppError(404, "NOT_FOUND", "Product not found.");
      }

      const pdfDoc = buildSpecSheetPdfDocument({
        product: {
          name: product.name,
          slug: product.slug,
          section: product.section,
          description: product.description,
          warrantyBadge: product.warrantyBadge,
          sourcePage: product.sourcePage,
          category: { name: product.category.name },
          series: product.series ? { name: product.series.name } : null,
          features: product.features,
          applications: product.applications,
          specColumns: product.specColumns,
          variants: product.variants.map((v) => ({
            id: v.id,
            specs: v.specs,
          })),
        },
        settings: {
          companyName: settings.companyName,
          address: settings.address,
          puMobile: settings.puMobile,
          castersMobile: settings.castersMobile,
        },
      });

      const buffer = await renderToBuffer(pdfDoc);
      reply.header("Content-Type", "application/pdf");
      reply.header(
        "Content-Disposition",
        `attachment; filename="${product.slug}-spec-sheet.pdf"`
      );
      return reply.send(buffer);
    }
  );

  r.get(
    "/api/v1/public/load-selector",
    {
      schema: {
        tags: ["Public"],
        summary: "Find matching variants meeting required load capacity",
        querystring: PaginationQuerySchema.extend({
          loadKg: z.coerce.number().optional(),
          diameter: z.coerce.number().optional(),
        }),
        response: {
          200: z.object({
            items: z.array(
              VariantDtoSchema.extend({
                product: z.object({
                  id: z.string(),
                  slug: z.string(),
                  name: z.string(),
                  warrantyBadge: z.boolean(),
                  category: CategoryDtoSchema,
                  series: SeriesDtoSchema.nullable(),
                  imageUrl: z.string().nullable(),
                }),
              })
            ),
            total: z.number(),
            page: z.number(),
            pageSize: z.number(),
          }),
        },
      },
    },
    async (req) => {
      const { loadKg, diameter, page, pageSize } = req.query;
      const items = await queryMatchingVariantsForLoad({
        requiredLoadKg: loadKg,
        wheelDiameterMm: diameter,
      });
      return paginateSlice(items, page, pageSize);
    }
  );

  r.get(
    "/api/v1/public/sitemap",
    {
      schema: {
        tags: ["Public"],
        summary: "Published category and product slugs for sitemap generation",
        response: {
          200: z.object({
            categories: z.array(z.object({ slug: z.string(), updatedAt: z.string() })),
            products: z.array(z.object({ slug: z.string(), updatedAt: z.string() })),
          }),
        },
      },
    },
    async () => {
      const [categories, products] = await Promise.all([
        prisma.category.findMany({ select: { slug: true, updatedAt: true } }),
        prisma.product.findMany({
          where: { status: "PUBLISHED" },
          select: { slug: true, updatedAt: true },
        }),
      ]);
      return {
        categories: categories.map((c) => ({ slug: c.slug, updatedAt: c.updatedAt.toISOString() })),
        products: products.map((p) => ({ slug: p.slug, updatedAt: p.updatedAt.toISOString() })),
      };
    }
  );
}
