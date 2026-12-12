import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { AppError, ErrorResponseSchema } from "../../lib/errors.js";
import { paginateSlice, PaginationQuerySchema } from "../../lib/pagination.js";
import { prisma, Prisma } from "../../lib/prisma.js";
import { requireAdmin } from "../../plugins/auth-guards.js";
import { recordAuditLog } from "../audit/audit.service.js";
import {
  CategoryDtoSchema,
  ProductDetailDtoSchema,
  ProductUpsertSchema,
  SeriesDtoSchema,
} from "./admin.schema.js";
import {
  buildAndValidateVariantKeys,
  mapProductSummary,
  validateSpecsAgainstColumns,
} from "./catalogue.repo.js";

const AdminProductRowSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  sourcePage: z.number(),
  status: z.enum(["DRAFT", "PUBLISHED"]),
  warrantyBadge: z.boolean(),
  categoryName: z.string(),
  seriesCode: z.string().nullable(),
  variantCount: z.number(),
  flaggedCount: z.number(),
  hasDuplicateSku: z.boolean(),
});

export async function registerAdminProductRoutes(app: FastifyInstance): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>();

  r.get(
    "/api/v1/admin/products",
    {
      schema: {
        tags: ["Admin"],
        summary: "List product families for admin with server-side filters and verification flags",
        querystring: PaginationQuerySchema.extend({
          pageSize: z.coerce.number().int().min(1).max(200).default(100),
          q: z.string().optional(),
          status: z.enum(["ALL", "PUBLISHED", "DRAFT"]).optional().default("ALL"),
          verifyOnly: z.coerce.boolean().optional().default(false),
        }),
        response: {
          200: z.object({
            items: z.array(AdminProductRowSchema),
            total: z.number(),
            page: z.number(),
            pageSize: z.number(),
          }),
          401: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      await requireAdmin(req, reply);
      const { q, status, verifyOnly, page, pageSize } = req.query;

      const [products, allVariants] = await Promise.all([
        prisma.product.findMany({
          include: {
            category: true,
            series: true,
            variants: {
              select: {
                sku: true,
                printedCode: true,
                needsVerification: true,
                codeIsGenerated: true,
              },
            },
          },
          orderBy: [{ sourcePage: "asc" }, { name: "asc" }],
        }),
        prisma.variant.findMany({
          select: { sku: true, printedCode: true, codeIsGenerated: true },
        }),
      ]);

      const skuCount = new Map<string, number>();
      for (const v of allVariants) {
        if (v.codeIsGenerated && !v.printedCode) continue;
        const code = (v.printedCode || v.sku).trim().toUpperCase();
        skuCount.set(code, (skuCount.get(code) ?? 0) + 1);
      }

      let rows = products.map((p) => {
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

      if (status !== "ALL") {
        rows = rows.filter((row) => row.status === status);
      }
      if (verifyOnly) {
        rows = rows.filter((row) => row.flaggedCount > 0 || row.hasDuplicateSku);
      }
      if (q && q.trim().length > 0) {
        const ql = q.trim().toLowerCase();
        rows = rows.filter(
          (row) =>
            row.name.toLowerCase().includes(ql) ||
            row.slug.toLowerCase().includes(ql) ||
            row.categoryName.toLowerCase().includes(ql) ||
            (row.seriesCode ?? "").toLowerCase().includes(ql)
        );
      }

      return paginateSlice(rows, page, pageSize);
    }
  );

  r.get(
    "/api/v1/admin/products/meta",
    {
      schema: {
        tags: ["Admin"],
        summary: "Fetch categories and series options for product editor",
        response: {
          200: z.object({
            categories: z.array(CategoryDtoSchema),
            series: z.array(SeriesDtoSchema),
          }),
          401: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      await requireAdmin(req, reply);
      const [categories, series] = await Promise.all([
        prisma.category.findMany({ orderBy: { order: "asc" } }),
        prisma.series.findMany({ orderBy: { code: "asc" } }),
      ]);
      return { categories, series };
    }
  );

  r.get(
    "/api/v1/admin/products/:id",
    {
      schema: {
        tags: ["Admin"],
        summary: "Get single product family for editing with duplicate SKU hints",
        params: z.object({ id: z.string() }),
        response: {
          200: z.object({
            product: ProductDetailDtoSchema,
            categories: z.array(CategoryDtoSchema),
            series: z.array(SeriesDtoSchema),
            duplicateCodes: z.array(z.string()),
          }),
          401: ErrorResponseSchema,
          404: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      await requireAdmin(req, reply);
      const [product, categories, series, allVariants] = await Promise.all([
        prisma.product.findUnique({
          where: { id: req.params.id },
          include: {
            category: true,
            series: true,
            images: { orderBy: { order: "asc" } },
            specColumns: { orderBy: { order: "asc" } },
            variants: { orderBy: [{ wheelDiameterMm: "asc" }, { sku: "asc" }] },
          },
        }),
        prisma.category.findMany({ orderBy: { order: "asc" } }),
        prisma.series.findMany({ orderBy: { code: "asc" } }),
        prisma.variant.findMany({
          select: { sku: true, printedCode: true, codeIsGenerated: true },
        }),
      ]);

      if (!product) {
        throw new AppError(404, "NOT_FOUND", "Product not found.");
      }

      const counts = new Map<string, number>();
      for (const v of allVariants) {
        if (v.codeIsGenerated && !v.printedCode) continue;
        const code = (v.printedCode || v.sku).trim().toUpperCase();
        counts.set(code, (counts.get(code) ?? 0) + 1);
      }

      const duplicateCodes = Array.from(counts.entries())
        .filter(([, count]) => count > 1)
        .map(([code]) => code);

      return {
        product: {
          ...mapProductSummary(product),
          specColumns: product.specColumns,
        },
        categories,
        series,
        duplicateCodes,
      };
    }
  );

  r.post(
    "/api/v1/admin/products",
    {
      schema: {
        tags: ["Admin"],
        summary: "Create a new product family and its variants",
        body: ProductUpsertSchema,
        response: {
          201: z.object({ id: z.string(), slug: z.string() }),
          400: ErrorResponseSchema,
          401: ErrorResponseSchema,
          409: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      const admin = await requireAdmin(req, reply);
      const data = req.body;

      const existingSlug = await prisma.product.findUnique({ where: { slug: data.slug } });
      if (existingSlug) {
        throw new AppError(409, "SLUG_EXISTS", "Product slug already exists.");
      }

      let seriesCode = "CUSTOM";
      if (data.seriesId) {
        const s = await prisma.series.findUnique({ where: { id: data.seriesId } });
        if (s) seriesCode = s.code;
      }

      validateSpecsAgainstColumns(data.specColumns, data.variants);
      const uniqueKeys = buildAndValidateVariantKeys({
        seriesCode,
        familySlug: data.slug.trim(),
        variants: data.variants,
      });

      const clashVariants = await prisma.variant.findMany({
        where: { uniqueKey: { in: uniqueKeys } },
        select: { uniqueKey: true },
      });
      if (clashVariants.length > 0) {
        throw new AppError(
          409,
          "DUPLICATE_SKU",
          `Variant key already exists: ${clashVariants[0].uniqueKey}`
        );
      }

      const created = await prisma.product.create({
        data: {
          name: data.name.trim(),
          slug: data.slug.trim(),
          categoryId: data.categoryId,
          seriesId: data.seriesId || null,
          seriesTags: data.seriesTags,
          section: data.section,
          description: data.description.trim(),
          features: data.features,
          applications: data.applications,
          warrantyBadge: data.warrantyBadge,
          sourcePage: data.sourcePage,
          status: data.status,
          seoTitle: data.seoTitle?.trim() || null,
          seoDescription: data.seoDescription?.trim() || null,
          images: {
            create: data.images.map((im) => ({
              url: im.url,
              alt: im.alt,
              order: im.order,
              isPlaceholder: im.isPlaceholder,
            })),
          },
          specColumns: {
            create: data.specColumns.map((col) => ({
              key: col.key,
              label: col.label,
              unit: col.unit,
              order: col.order,
            })),
          },
          variants: {
            create: data.variants.map((v, idx) => ({
              uniqueKey: uniqueKeys[idx],
              sku: v.sku.trim(),
              printedCode: v.printedCode?.trim() || null,
              codeIsGenerated: v.codeIsGenerated,
              type: v.type,
              wheelMaterial: v.wheelMaterial.trim(),
              wheelDiameterMm: v.wheelDiameterMm ?? null,
              loadKg: v.loadKg ?? null,
              specs: v.specs as Prisma.InputJsonValue,
              rawSpecs: (Object.keys(v.rawSpecs).length > 0
                ? v.rawSpecs
                : v.specs) as Prisma.InputJsonValue,
              needsVerification: v.needsVerification,
              verificationNote: v.verificationNote?.trim() || null,
            })),
          },
        },
      });

      await recordAuditLog({
        userId: admin.id,
        action: "CREATE_PRODUCT",
        entityType: "Product",
        entityId: created.id,
        summary: `Created product family ${created.name} (${created.slug})`,
      });

      return reply.status(201).send({ id: created.id, slug: created.slug });
    }
  );

  r.put(
    "/api/v1/admin/products/:id",
    {
      schema: {
        tags: ["Admin"],
        summary: "Update a product family, spec columns, images, and variants",
        params: z.object({ id: z.string() }),
        body: ProductUpsertSchema,
        response: {
          200: z.object({ ok: z.literal(true) }),
          400: ErrorResponseSchema,
          401: ErrorResponseSchema,
          404: ErrorResponseSchema,
          409: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      const admin = await requireAdmin(req, reply);
      const { id } = req.params;
      const existing = await prisma.product.findUnique({ where: { id } });
      if (!existing) {
        throw new AppError(404, "NOT_FOUND", "Product not found.");
      }

      const data = req.body;
      if (data.slug !== existing.slug) {
        const clash = await prisma.product.findUnique({ where: { slug: data.slug } });
        if (clash) {
          throw new AppError(409, "SLUG_EXISTS", "Slug already in use.");
        }
      }

      let seriesCode = "CUSTOM";
      if (data.seriesId) {
        const s = await prisma.series.findUnique({ where: { id: data.seriesId } });
        if (s) seriesCode = s.code;
      }

      validateSpecsAgainstColumns(data.specColumns, data.variants);
      const uniqueKeys = buildAndValidateVariantKeys({
        seriesCode,
        familySlug: data.slug.trim(),
        variants: data.variants,
      });

      const clashOther = await prisma.variant.findMany({
        where: {
          uniqueKey: { in: uniqueKeys },
          productId: { not: id },
        },
        select: { uniqueKey: true },
      });
      if (clashOther.length > 0) {
        throw new AppError(
          409,
          "DUPLICATE_SKU",
          `Variant key conflicts with another product: ${clashOther[0].uniqueKey}`
        );
      }

      await prisma.$transaction(async (tx) => {
        await tx.product.update({
          where: { id },
          data: {
            name: data.name.trim(),
            slug: data.slug.trim(),
            categoryId: data.categoryId,
            seriesId: data.seriesId || null,
            seriesTags: data.seriesTags,
            section: data.section,
            description: data.description.trim(),
            features: data.features,
            applications: data.applications,
            warrantyBadge: data.warrantyBadge,
            sourcePage: data.sourcePage,
            status: data.status,
            seoTitle: data.seoTitle?.trim() || null,
            seoDescription: data.seoDescription?.trim() || null,
          },
        });

        await tx.productImage.deleteMany({ where: { productId: id } });
        if (data.images.length > 0) {
          await tx.productImage.createMany({
            data: data.images.map((im) => ({
              productId: id,
              url: im.url,
              alt: im.alt,
              order: im.order,
              isPlaceholder: im.isPlaceholder,
            })),
          });
        }

        await tx.specColumn.deleteMany({ where: { productId: id } });
        await tx.specColumn.createMany({
          data: data.specColumns.map((col) => ({
            productId: id,
            key: col.key,
            label: col.label,
            unit: col.unit,
            order: col.order,
          })),
        });

        const keepIds = new Set<string>();
        const existingVariants = await tx.variant.findMany({
          where: { productId: id },
          select: { id: true },
        });
        const existingIdSet = new Set(existingVariants.map((v) => v.id));

        for (let idx = 0; idx < data.variants.length; idx++) {
          const v = data.variants[idx];
          const uniqueKey = uniqueKeys[idx];
          if (v.id && existingIdSet.has(v.id)) {
            keepIds.add(v.id);
            await tx.variant.update({
              where: { id: v.id },
              data: {
                uniqueKey,
                sku: v.sku.trim(),
                printedCode: v.printedCode?.trim() || null,
                codeIsGenerated: v.codeIsGenerated,
                type: v.type,
                wheelMaterial: v.wheelMaterial.trim(),
                wheelDiameterMm: v.wheelDiameterMm ?? null,
                loadKg: v.loadKg ?? null,
                specs: v.specs as Prisma.InputJsonValue,
                rawSpecs: (Object.keys(v.rawSpecs).length > 0
                  ? v.rawSpecs
                  : v.specs) as Prisma.InputJsonValue,
                needsVerification: v.needsVerification,
                verificationNote: v.verificationNote?.trim() || null,
              },
            });
          } else {
            const createdV = await tx.variant.create({
              data: {
                productId: id,
                uniqueKey,
                sku: v.sku.trim(),
                printedCode: v.printedCode?.trim() || null,
                codeIsGenerated: v.codeIsGenerated,
                type: v.type,
                wheelMaterial: v.wheelMaterial.trim(),
                wheelDiameterMm: v.wheelDiameterMm ?? null,
                loadKg: v.loadKg ?? null,
                specs: v.specs as Prisma.InputJsonValue,
                rawSpecs: (Object.keys(v.rawSpecs).length > 0
                  ? v.rawSpecs
                  : v.specs) as Prisma.InputJsonValue,
                needsVerification: v.needsVerification,
                verificationNote: v.verificationNote?.trim() || null,
              },
            });
            keepIds.add(createdV.id);
          }
        }

        const toDelete = existingVariants
          .map((v) => v.id)
          .filter((vid) => !keepIds.has(vid));
        if (toDelete.length > 0) {
          await tx.variant.deleteMany({ where: { id: { in: toDelete } } });
        }
      });

      await recordAuditLog({
        userId: admin.id,
        action: "UPDATE_PRODUCT",
        entityType: "Product",
        entityId: id,
        summary: `Updated product family ${data.name} (${data.variants.length} variants)`,
      });

      return { ok: true as const };
    }
  );

  r.delete(
    "/api/v1/admin/products/:id",
    {
      schema: {
        tags: ["Admin"],
        summary: "Delete a product family",
        params: z.object({ id: z.string() }),
        response: {
          200: z.object({ ok: z.literal(true) }),
          401: ErrorResponseSchema,
          404: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      const admin = await requireAdmin(req, reply);
      const { id } = req.params;
      const existing = await prisma.product.findUnique({ where: { id } });
      if (!existing) {
        throw new AppError(404, "NOT_FOUND", "Product not found.");
      }

      await prisma.product.delete({ where: { id } });
      await recordAuditLog({
        userId: admin.id,
        action: "DELETE_PRODUCT",
        entityType: "Product",
        entityId: id,
        summary: `Deleted product family ${existing.name} (${existing.slug})`,
      });

      return { ok: true as const };
    }
  );

  r.post(
    "/api/v1/admin/products/bulk",
    {
      schema: {
        tags: ["Admin"],
        summary: "Bulk publish or draft product families",
        body: z.object({
          ids: z.array(z.string().min(1)).min(1),
          status: z.enum(["DRAFT", "PUBLISHED"]),
        }),
        response: {
          200: z.object({ ok: z.literal(true), count: z.number() }),
          400: ErrorResponseSchema,
          401: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      const admin = await requireAdmin(req, reply);
      const res = await prisma.product.updateMany({
        where: { id: { in: req.body.ids } },
        data: { status: req.body.status },
      });

      await recordAuditLog({
        userId: admin.id,
        action: "BULK_PRODUCT_STATUS",
        entityType: "Product",
        entityId: req.body.ids.join(","),
        summary: `Set ${res.count} product families to ${req.body.status}`,
      });

      return { ok: true as const, count: res.count };
    }
  );
}
