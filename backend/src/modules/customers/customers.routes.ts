import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { ErrorResponseSchema } from "../../lib/errors.js";
import { paginateSlice, PaginationQuerySchema } from "../../lib/pagination.js";
import { prisma } from "../../lib/prisma.js";
import { requireAdmin } from "../../plugins/auth-guards.js";

export async function registerCustomerAdminRoutes(app: FastifyInstance): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>();

  r.get(
    "/api/v1/admin/dashboard",
    {
      schema: {
        tags: ["Admin"],
        summary: "Admin dashboard KPIs, recent enquiries, and top requested categories",
        response: {
          200: z.object({
            newCount: z.number(),
            inReviewCount: z.number(),
            quotedCount: z.number(),
            verificationCount: z.number(),
            totalProducts: z.number(),
            recentEnquiries: z.array(
              z.object({
                id: z.string(),
                ref: z.string(),
                type: z.enum(["QUOTE", "CUSTOM_DEVELOPMENT", "GENERAL"]),
                status: z.enum(["NEW", "IN_REVIEW", "QUOTED", "CLOSED"]),
                isDemo: z.boolean(),
                contactName: z.string(),
                companyName: z.string(),
                phone: z.string(),
                itemCount: z.number(),
              })
            ),
            topCategories: z.array(
              z.object({
                name: z.string(),
                count: z.number(),
              })
            ),
          }),
          401: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      await requireAdmin(req, reply);
      const [
        newCount,
        inReviewCount,
        quotedCount,
        verificationCount,
        recentEnquiries,
        enquiryItems,
        totalProducts,
      ] = await Promise.all([
        prisma.enquiry.count({ where: { status: "NEW" } }),
        prisma.enquiry.count({ where: { status: "IN_REVIEW" } }),
        prisma.enquiry.count({ where: { status: "QUOTED" } }),
        prisma.variant.count({ where: { needsVerification: true } }),
        prisma.enquiry.findMany({
          include: { _count: { select: { items: true } } },
          orderBy: { createdAt: "desc" },
          take: 8,
        }),
        prisma.enquiryItem.findMany({
          include: { product: { include: { category: true } } },
        }),
        prisma.product.count(),
      ]);

      const categoryCounts = new Map<string, { name: string; count: number }>();
      for (const item of enquiryItems) {
        const slug = item.product.category.slug;
        const prev = categoryCounts.get(slug);
        if (prev) prev.count += 1;
        else categoryCounts.set(slug, { name: item.product.category.name, count: 1 });
      }
      const topCategories = Array.from(categoryCounts.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      return {
        newCount,
        inReviewCount,
        quotedCount,
        verificationCount,
        totalProducts,
        recentEnquiries: recentEnquiries.map((e) => ({
          id: e.id,
          ref: e.ref,
          type: e.type,
          status: e.status,
          isDemo: e.isDemo,
          contactName: e.contactName,
          companyName: e.companyName,
          phone: e.phone,
          itemCount: e._count.items,
        })),
        topCategories,
      };
    }
  );

  r.get(
    "/api/v1/admin/customers",
    {
      schema: {
        tags: ["Admin"],
        summary: "List registered customers and guest enquiry contacts",
        querystring: PaginationQuerySchema.extend({
          pageSize: z.coerce.number().int().min(1).max(200).default(100),
        }),
        response: {
          200: z.object({
            items: z.array(
              z.object({
                id: z.string(),
                name: z.string(),
                email: z.string(),
                phone: z.string().nullable(),
                company: z.string().nullable(),
                city: z.string().nullable(),
                isDemo: z.boolean(),
                enquiryCount: z.number(),
                createdAt: z.string(),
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
      const customers = await prisma.user.findMany({
        where: { role: "CUSTOMER" },
        include: { _count: { select: { enquiries: true } } },
        orderBy: { createdAt: "desc" },
      });

      const rows = customers.map((c) => ({
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone,
        company: c.company,
        city: c.city,
        isDemo: c.isDemo,
        enquiryCount: c._count.enquiries,
        createdAt: c.createdAt.toISOString(),
      }));

      return paginateSlice(rows, page, pageSize);
    }
  );
}
