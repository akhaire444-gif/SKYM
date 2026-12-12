import crypto from "node:crypto";
import { renderToBuffer } from "@react-pdf/renderer";
import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { calculateQuotationTotals } from "../../config/constants.js";
import { AppError, ErrorResponseSchema } from "../../lib/errors.js";
import { paginateSlice, PaginationQuerySchema } from "../../lib/pagination.js";
import { prisma } from "../../lib/prisma.js";
import { buildQuotationPdfDocument } from "../../pdf/quotation-pdf.js";
import { requireAdmin, requireCustomer } from "../../plugins/auth-guards.js";
import { recordAuditLog } from "../audit/audit.service.js";
import { getCompanySettingsDto } from "../settings/settings.service.js";

export const QuotationLineInputSchema = z.object({
  variantId: z.string().nullable().optional(),
  sku: z.string().min(1),
  description: z.string().min(1),
  qty: z.number().int().min(1).max(999999),
  unitPrice: z.number().min(0).max(100000000),
});

export const QuotationUpsertSchema = z.object({
  enquiryId: z.string().nullable().optional(),
  customerName: z.string().min(1).max(160),
  customerCompany: z.string().max(200).optional().default(""),
  customerPhone: z.string().max(40).optional().default(""),
  customerEmail: z.string().max(160).optional().default(""),
  customerCity: z.string().max(120).optional().default(""),
  status: z.enum(["DRAFT", "SENT"]).default("DRAFT"),
  validUntil: z.string().nullable().optional(),
  gstRate: z.number().min(0).max(50).default(18),
  notes: z.string().max(4000).optional().default(""),
  lines: z.array(QuotationLineInputSchema).min(1),
});

const TotalsSchema = z.object({
  subtotal: z.number(),
  gstRate: z.number(),
  cgstRate: z.number(),
  sgstRate: z.number(),
  cgst: z.number(),
  sgst: z.number(),
  totalGst: z.number(),
  grandTotal: z.number(),
});

const QuotationLineDtoSchema = z.object({
  id: z.string(),
  variantId: z.string().nullable(),
  sku: z.string(),
  description: z.string(),
  qty: z.number(),
  unitPrice: z.number(),
  order: z.number(),
});

const VariantOptionDtoSchema = z.object({
  id: z.string(),
  sku: z.string(),
  printedCode: z.string().nullable(),
  productName: z.string(),
  type: z.string(),
  wheelDiameterMm: z.number().nullable(),
  loadKg: z.number().nullable(),
});

function generateQuotationRef() {
  const now = new Date();
  return `QT-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}-${crypto
    .randomBytes(2)
    .toString("hex")
    .toUpperCase()}`;
}

async function renderQuotationPdfBuffer(quotationId: string, customerCheck?: { id: string; email: string }) {
  const [quotation, settings] = await Promise.all([
    prisma.quotation.findUnique({
      where: { id: quotationId },
      include: {
        enquiry: true,
        lines: { orderBy: { order: "asc" } },
      },
    }),
    getCompanySettingsDto(),
  ]);

  if (!quotation) {
    throw new AppError(404, "NOT_FOUND", "Quotation not found.");
  }

  if (customerCheck) {
    const isOwnerCustomer =
      quotation.status === "SENT" &&
      (quotation.enquiry?.userId === customerCheck.id ||
        (quotation.customerEmail &&
          quotation.customerEmail.toLowerCase() === customerCheck.email.toLowerCase()));
    if (!isOwnerCustomer) {
      throw new AppError(403, "FORBIDDEN", "Access to this quotation is forbidden.");
    }
  }

  const doc = buildQuotationPdfDocument({
    ref: quotation.ref,
    status: quotation.status,
    createdAt: quotation.createdAt,
    validUntil: quotation.validUntil,
    gstRate: quotation.gstRate,
    notes: quotation.notes,
    customerName: quotation.customerName,
    customerCompany: quotation.customerCompany,
    customerPhone: quotation.customerPhone,
    customerEmail: quotation.customerEmail,
    customerCity: quotation.customerCity,
    lines: quotation.lines,
    settings: {
      companyName: settings.companyName,
      subtitle: settings.subtitle,
      address: settings.address,
      puMobile: settings.puMobile,
      castersMobile: settings.castersMobile,
      email: settings.email,
      gstin: settings.gstin,
      quotationTerms: settings.quotationTerms,
    },
  });

  const buffer = await renderToBuffer(doc);
  return { ref: quotation.ref, buffer };
}

export async function registerQuotationRoutes(app: FastifyInstance): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>();

  // Customer Quotation PDF Download
  r.get(
    "/api/v1/customer/quotations/:id/pdf",
    {
      schema: {
        tags: ["Customer"],
        summary: "Download a sent quotation PDF owned by the signed-in customer",
        params: z.object({ id: z.string() }),
        response: {
          200: z.unknown(),
          401: ErrorResponseSchema,
          403: ErrorResponseSchema,
          404: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      const customer = await requireCustomer(req);
      const { ref, buffer } = await renderQuotationPdfBuffer(req.params.id, {
        id: customer.id,
        email: customer.email,
      });
      reply.header("Content-Type", "application/pdf");
      reply.header("Content-Disposition", `attachment; filename="${ref}.pdf"`);
      return reply.send(buffer);
    }
  );

  // Admin Quotation PDF Download
  r.get(
    "/api/v1/admin/quotations/:id/pdf",
    {
      schema: {
        tags: ["Admin"],
        summary: "Download quotation PDF from admin console",
        params: z.object({ id: z.string() }),
        response: {
          200: z.unknown(),
          401: ErrorResponseSchema,
          404: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      await requireAdmin(req, reply);
      const { ref, buffer } = await renderQuotationPdfBuffer(req.params.id);
      reply.header("Content-Type", "application/pdf");
      reply.header("Content-Disposition", `attachment; filename="${ref}.pdf"`);
      return reply.send(buffer);
    }
  );

  // Admin Quotations List
  r.get(
    "/api/v1/admin/quotations",
    {
      schema: {
        tags: ["Admin"],
        summary: "List quotations with server-computed GST totals",
        querystring: PaginationQuerySchema.extend({
          pageSize: z.coerce.number().int().min(1).max(200).default(100),
        }),
        response: {
          200: z.object({
            items: z.array(
              z.object({
                id: z.string(),
                ref: z.string(),
                status: z.enum(["DRAFT", "SENT"]),
                isDemo: z.boolean(),
                customerName: z.string(),
                customerCompany: z.string(),
                customerCity: z.string(),
                enquiryRef: z.string().nullable(),
                lineCount: z.number(),
                totals: TotalsSchema,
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
      const quotations = await prisma.quotation.findMany({
        include: {
          enquiry: { select: { ref: true } },
          lines: true,
        },
        orderBy: { createdAt: "desc" },
      });

      const rows = quotations.map((q) => ({
        id: q.id,
        ref: q.ref,
        status: q.status,
        isDemo: q.isDemo,
        customerName: q.customerName,
        customerCompany: q.customerCompany,
        customerCity: q.customerCity,
        enquiryRef: q.enquiry?.ref ?? null,
        lineCount: q.lines.length,
        totals: calculateQuotationTotals(q.lines, q.gstRate),
        createdAt: q.createdAt.toISOString(),
      }));

      return paginateSlice(rows, page, pageSize);
    }
  );

  // Admin New Quotation Defaults & Variant Lookup Options
  r.get(
    "/api/v1/admin/quotations/meta",
    {
      schema: {
        tags: ["Admin"],
        summary: "Get default GST rate and catalogue variant lookup options for quotation builder",
        response: {
          200: z.object({
            defaultGstRate: z.number(),
            variants: z.array(VariantOptionDtoSchema),
          }),
          401: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      await requireAdmin(req, reply);
      const [settings, variants] = await Promise.all([
        getCompanySettingsDto(),
        prisma.variant.findMany({
          include: { product: { select: { name: true } } },
          orderBy: [{ product: { name: "asc" } }, { sku: "asc" }],
        }),
      ]);
      return {
        defaultGstRate: settings.defaultGstRate,
        variants: variants.map((v) => ({
          id: v.id,
          sku: v.sku,
          printedCode: v.printedCode,
          productName: v.product.name,
          type: v.type,
          wheelDiameterMm: v.wheelDiameterMm,
          loadKg: v.loadKg,
        })),
      };
    }
  );

  // Admin Get Single Quotation
  r.get(
    "/api/v1/admin/quotations/:id",
    {
      schema: {
        tags: ["Admin"],
        summary: "Get single quotation with lines, server totals, and variant lookup options",
        params: z.object({ id: z.string() }),
        response: {
          200: z.object({
            quotation: z.object({
              id: z.string(),
              ref: z.string(),
              enquiryId: z.string().nullable(),
              enquiryRef: z.string().nullable(),
              customerName: z.string(),
              customerCompany: z.string(),
              customerPhone: z.string(),
              customerEmail: z.string(),
              customerCity: z.string(),
              status: z.enum(["DRAFT", "SENT"]),
              validUntil: z.string().nullable(),
              gstRate: z.number(),
              notes: z.string(),
              lines: z.array(QuotationLineDtoSchema),
              totals: TotalsSchema,
            }),
            variants: z.array(VariantOptionDtoSchema),
          }),
          401: ErrorResponseSchema,
          404: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      await requireAdmin(req, reply);
      const [quotation, variants] = await Promise.all([
        prisma.quotation.findUnique({
          where: { id: req.params.id },
          include: {
            enquiry: { select: { ref: true } },
            lines: { orderBy: { order: "asc" } },
          },
        }),
        prisma.variant.findMany({
          include: { product: { select: { name: true } } },
          orderBy: [{ product: { name: "asc" } }, { sku: "asc" }],
        }),
      ]);

      if (!quotation) {
        throw new AppError(404, "NOT_FOUND", "Quotation not found.");
      }

      return {
        quotation: {
          id: quotation.id,
          ref: quotation.ref,
          enquiryId: quotation.enquiryId,
          enquiryRef: quotation.enquiry?.ref ?? null,
          customerName: quotation.customerName,
          customerCompany: quotation.customerCompany,
          customerPhone: quotation.customerPhone,
          customerEmail: quotation.customerEmail,
          customerCity: quotation.customerCity,
          status: quotation.status,
          validUntil: quotation.validUntil ? quotation.validUntil.toISOString() : null,
          gstRate: quotation.gstRate,
          notes: quotation.notes,
          lines: quotation.lines,
          totals: calculateQuotationTotals(quotation.lines, quotation.gstRate),
        },
        variants: variants.map((v) => ({
          id: v.id,
          sku: v.sku,
          printedCode: v.printedCode,
          productName: v.product.name,
          type: v.type,
          wheelDiameterMm: v.wheelDiameterMm,
          loadKg: v.loadKg,
        })),
      };
    }
  );

  // Admin Create Quotation
  r.post(
    "/api/v1/admin/quotations",
    {
      schema: {
        tags: ["Admin"],
        summary: "Create a new quotation with server-computed GST totals",
        body: QuotationUpsertSchema,
        response: {
          201: z.object({ id: z.string(), ref: z.string(), totals: TotalsSchema }),
          400: ErrorResponseSchema,
          401: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      const admin = await requireAdmin(req, reply);
      const d = req.body;
      const ref = generateQuotationRef();

      const created = await prisma.$transaction(async (tx) => {
        const q = await tx.quotation.create({
          data: {
            ref,
            enquiryId: d.enquiryId || null,
            customerName: d.customerName.trim(),
            customerCompany: d.customerCompany.trim(),
            customerPhone: d.customerPhone.trim(),
            customerEmail: d.customerEmail.trim(),
            customerCity: d.customerCity.trim(),
            status: d.status,
            validUntil: d.validUntil ? new Date(d.validUntil) : null,
            gstRate: d.gstRate,
            notes: d.notes.trim(),
            lines: {
              create: d.lines.map((l, idx) => ({
                variantId: l.variantId || null,
                sku: l.sku.trim(),
                description: l.description.trim(),
                qty: l.qty,
                unitPrice: l.unitPrice,
                order: idx + 1,
              })),
            },
          },
          include: { lines: true },
        });

        if (d.status === "SENT" && d.enquiryId) {
          await tx.enquiry.update({
            where: { id: d.enquiryId },
            data: { status: "QUOTED" },
          });
        }
        return q;
      });

      await recordAuditLog({
        userId: admin.id,
        action: "CREATE_QUOTATION",
        entityType: "Quotation",
        entityId: created.id,
        summary: `Created quotation ${created.ref} (${created.status})`,
      });

      return reply.status(201).send({
        id: created.id,
        ref: created.ref,
        totals: calculateQuotationTotals(created.lines, created.gstRate),
      });
    }
  );

  // Admin Update Quotation
  r.put(
    "/api/v1/admin/quotations/:id",
    {
      schema: {
        tags: ["Admin"],
        summary: "Update a quotation and recalculate GST totals",
        params: z.object({ id: z.string() }),
        body: QuotationUpsertSchema,
        response: {
          200: z.object({
            ok: z.literal(true),
            id: z.string(),
            ref: z.string(),
            totals: TotalsSchema,
          }),
          400: ErrorResponseSchema,
          401: ErrorResponseSchema,
          404: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      const admin = await requireAdmin(req, reply);
      const { id } = req.params;
      const existing = await prisma.quotation.findUnique({ where: { id } });
      if (!existing) {
        throw new AppError(404, "NOT_FOUND", "Quotation not found.");
      }

      const d = req.body;
      const updated = await prisma.$transaction(async (tx) => {
        await tx.quotationLine.deleteMany({ where: { quotationId: id } });
        const q = await tx.quotation.update({
          where: { id },
          data: {
            customerName: d.customerName.trim(),
            customerCompany: d.customerCompany.trim(),
            customerPhone: d.customerPhone.trim(),
            customerEmail: d.customerEmail.trim(),
            customerCity: d.customerCity.trim(),
            status: d.status,
            validUntil: d.validUntil ? new Date(d.validUntil) : null,
            gstRate: d.gstRate,
            notes: d.notes.trim(),
            lines: {
              create: d.lines.map((l, idx) => ({
                variantId: l.variantId || null,
                sku: l.sku.trim(),
                description: l.description.trim(),
                qty: l.qty,
                unitPrice: l.unitPrice,
                order: idx + 1,
              })),
            },
          },
          include: { lines: true },
        });

        if (d.status === "SENT" && q.enquiryId) {
          await tx.enquiry.update({
            where: { id: q.enquiryId },
            data: { status: "QUOTED" },
          });
        }
        return q;
      });

      await recordAuditLog({
        userId: admin.id,
        action: "UPDATE_QUOTATION",
        entityType: "Quotation",
        entityId: updated.id,
        summary: `Saved quotation ${updated.ref} (${updated.status})`,
      });

      return {
        ok: true as const,
        id: updated.id,
        ref: updated.ref,
        totals: calculateQuotationTotals(updated.lines, updated.gstRate),
      };
    }
  );

  // Admin Delete Quotation
  r.delete(
    "/api/v1/admin/quotations/:id",
    {
      schema: {
        tags: ["Admin"],
        summary: "Delete a quotation",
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
      const existing = await prisma.quotation.findUnique({ where: { id } });
      if (!existing) {
        throw new AppError(404, "NOT_FOUND", "Quotation not found.");
      }

      await prisma.quotation.delete({ where: { id } });
      await recordAuditLog({
        userId: admin.id,
        action: "DELETE_QUOTATION",
        entityType: "Quotation",
        entityId: id,
        summary: `Deleted quotation ${existing.ref}`,
      });

      return { ok: true as const };
    }
  );
}
