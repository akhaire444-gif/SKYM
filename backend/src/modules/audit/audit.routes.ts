import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { requireAdmin } from "../../plugins/auth-guards.js";
import { PaginationQuerySchema } from "../../lib/pagination.js";
import { ErrorResponseSchema } from "../../lib/errors.js";

export const AuditLogItemSchema = z.object({
  id: z.string(),
  action: z.string(),
  entityType: z.string(),
  entityId: z.string(),
  summary: z.string(),
  metadata: z.record(z.string(), z.unknown()),
  createdAt: z.string(),
  user: z
    .object({
      id: z.string(),
      name: z.string(),
      email: z.string(),
    })
    .nullable(),
});

export async function registerAuditRoutes(app: FastifyInstance): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>();

  r.get(
    "/api/v1/admin/audit",
    {
      schema: {
        tags: ["Admin"],
        summary: "List audit log entries",
        querystring: PaginationQuerySchema,
        response: {
          200: z.object({
            items: z.array(AuditLogItemSchema),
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
      const [total, logs] = await Promise.all([
        prisma.auditLog.count(),
        prisma.auditLog.findMany({
          include: { user: { select: { id: true, name: true, email: true } } },
          orderBy: { createdAt: "desc" },
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
      ]);

      return {
        items: logs.map((l) => ({
          id: l.id,
          action: l.action,
          entityType: l.entityType,
          entityId: l.entityId,
          summary: l.summary,
          metadata: (typeof l.metadata === "object" && l.metadata !== null && !Array.isArray(l.metadata)
            ? l.metadata
            : {}) as Record<string, unknown>,
          createdAt: l.createdAt.toISOString(),
          user: l.user,
        })),
        total,
        page,
        pageSize,
      };
    }
  );
}
