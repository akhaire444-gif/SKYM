import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { AppError, ErrorResponseSchema } from "../../lib/errors.js";
import { paginateSlice, PaginationQuerySchema } from "../../lib/pagination.js";
import { prisma, Prisma } from "../../lib/prisma.js";
import { requireAdmin } from "../../plugins/auth-guards.js";
import { recordAuditLog } from "../audit/audit.service.js";
import { VariantDtoSchema } from "../catalogue/admin.schema.js";
import { mapVariant } from "../catalogue/catalogue.repo.js";

const DataReviewConfirmSchema = z.object({
  needsVerification: z.boolean().default(false),
  verificationNote: z.string().nullable().optional(),
  sku: z.string().min(1).optional(),
  printedCode: z.string().nullable().optional(),
  specs: z.record(z.string(), z.unknown()).optional(),
});

export async function registerDataReviewRoutes(app: FastifyInstance): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>();

  r.get(
    "/api/v1/admin/data-review",
    {
      schema: {
        tags: ["Admin"],
        summary: "List variants flagged for needsVerification",
        querystring: PaginationQuerySchema,
        response: {
          200: z.object({
            items: z.array(
              VariantDtoSchema.extend({
                productName: z.string(),
                productSlug: z.string(),
                sourcePage: z.number(),
              })
            ),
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
      const { page, pageSize } = req.query;
      const flagged = await prisma.variant.findMany({
        where: { needsVerification: true },
        include: {
          product: { select: { name: true, slug: true, sourcePage: true } },
        },
        orderBy: [{ product: { sourcePage: "asc" } }, { sku: "asc" }],
      });

      const items = flagged.map((v) => ({
        ...mapVariant(v),
        productName: v.product.name,
        productSlug: v.product.slug,
        sourcePage: v.product.sourcePage,
      }));
      return paginateSlice(items, page, pageSize);
    }
  );

  r.patch(
    "/api/v1/admin/data-review/:variantId",
    {
      schema: {
        tags: ["Admin"],
        summary: "Confirm or update a flagged catalogue variant",
        params: z.object({ variantId: z.string() }),
        body: DataReviewConfirmSchema,
        response: {
          200: z.object({ variant: VariantDtoSchema }),
          400: ErrorResponseSchema,
          401: ErrorResponseSchema,
          404: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      const admin = await requireAdmin(req, reply);
      const { variantId } = req.params;
      const existing = await prisma.variant.findUnique({
        where: { id: variantId },
        include: { product: { select: { name: true } } },
      });
      if (!existing) {
        throw new AppError(404, "NOT_FOUND", "Variant not found.");
      }

      const d = req.body;
      const updated = await prisma.variant.update({
        where: { id: variantId },
        data: {
          needsVerification: d.needsVerification,
          verificationNote:
            d.verificationNote !== undefined ? d.verificationNote : existing.verificationNote,
          ...(d.sku ? { sku: d.sku.trim() } : {}),
          ...(d.printedCode !== undefined ? { printedCode: d.printedCode } : {}),
          ...(d.specs ? { specs: d.specs as Prisma.InputJsonValue } : {}),
        },
      });

      await recordAuditLog({
        userId: admin.id,
        action: "VERIFY_VARIANT",
        entityType: "Variant",
        entityId: updated.id,
        summary: `Verified variant ${updated.sku} on ${existing.product.name}`,
      });

      return { variant: mapVariant(updated) };
    }
  );
}
