import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { AppError, ErrorResponseSchema } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import { requireAdmin } from "../../plugins/auth-guards.js";
import { recordAuditLog } from "../audit/audit.service.js";
import { CategoryDtoSchema, SeriesDtoSchema } from "./admin.schema.js";

const CategoryUpsertSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2).max(120),
  slug: z.string().min(2).max(120).regex(/^[a-z0-9-]+$/),
  description: z.string().max(400).optional().default(""),
  order: z.number().int().min(1).default(1),
});

const SeriesUpsertSchema = z.object({
  code: z.string().min(2).max(20).regex(/^[A-Z0-9-]+$/),
  name: z.string().min(2).max(120),
});

export async function registerAdminTaxonomyRoutes(app: FastifyInstance): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>();

  r.get(
    "/api/v1/admin/categories",
    {
      schema: {
        tags: ["Admin"],
        summary: "List all categories with product counts",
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
        prisma.category.findMany({
          include: { _count: { select: { products: true } } },
          orderBy: { order: "asc" },
        }),
        prisma.series.findMany({
          include: { _count: { select: { products: true } } },
          orderBy: { code: "asc" },
        }),
      ]);

      return {
        categories: categories.map((c) => ({
          id: c.id,
          slug: c.slug,
          name: c.name,
          description: c.description,
          parentId: c.parentId,
          order: c.order,
          productCount: c._count.products,
        })),
        series: series.map((s) => ({
          id: s.id,
          code: s.code,
          name: s.name,
          productCount: s._count.products,
        })),
      };
    }
  );

  r.post(
    "/api/v1/admin/categories",
    {
      schema: {
        tags: ["Admin"],
        summary: "Create or update a category",
        body: CategoryUpsertSchema,
        response: {
          200: z.object({ category: CategoryDtoSchema }),
          201: z.object({ category: CategoryDtoSchema }),
          400: ErrorResponseSchema,
          401: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      const admin = await requireAdmin(req, reply);
      const d = req.body;

      if (d.id) {
        const updated = await prisma.category.update({
          where: { id: d.id },
          data: {
            name: d.name.trim(),
            slug: d.slug.trim(),
            description: d.description.trim(),
            order: d.order,
          },
        });
        await recordAuditLog({
          userId: admin.id,
          action: "UPDATE_CATEGORY",
          entityType: "Category",
          entityId: updated.id,
          summary: `Updated category ${updated.name}`,
        });
        return { category: updated };
      }

      const existing = await prisma.category.findUnique({ where: { slug: d.slug.trim() } });
      if (existing) {
        throw new AppError(409, "SLUG_EXISTS", "Category slug already exists.");
      }

      const created = await prisma.category.create({
        data: {
          name: d.name.trim(),
          slug: d.slug.trim(),
          description: d.description.trim(),
          order: d.order,
        },
      });
      await recordAuditLog({
        userId: admin.id,
        action: "CREATE_CATEGORY",
        entityType: "Category",
        entityId: created.id,
        summary: `Created category ${created.name}`,
      });
      return reply.status(201).send({ category: created });
    }
  );

  r.post(
    "/api/v1/admin/series",
    {
      schema: {
        tags: ["Admin"],
        summary: "Create or update a series",
        body: SeriesUpsertSchema,
        response: {
          201: z.object({ series: SeriesDtoSchema }),
          400: ErrorResponseSchema,
          401: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      const admin = await requireAdmin(req, reply);
      const code = req.body.code.trim().toUpperCase();
      const name = req.body.name.trim();
      const created = await prisma.series.upsert({
        where: { code },
        update: { name },
        create: { code, name },
      });

      await recordAuditLog({
        userId: admin.id,
        action: "UPSERT_SERIES",
        entityType: "Series",
        entityId: created.id,
        summary: `Saved series ${created.code} — ${created.name}`,
      });

      return reply.status(201).send({ series: created });
    }
  );
}
