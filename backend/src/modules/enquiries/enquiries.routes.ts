import crypto from "node:crypto";
import path from "node:path";
import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { calculateQuotationTotals, VARIANT_TYPE_LABELS } from "../../config/constants.js";
import { getEnv } from "../../config/env.js";
import { AppError, ErrorResponseSchema } from "../../lib/errors.js";
import { paginateSlice, PaginationQuerySchema } from "../../lib/pagination.js";
import { prisma } from "../../lib/prisma.js";
import { createSignedFileUrl } from "../../lib/session.js";
import {
  readOptionalCustomer,
  requireAdmin,
  requireCustomer,
} from "../../plugins/auth-guards.js";
import { recordAuditLog } from "../audit/audit.service.js";
import { getCompanySettingsDto } from "../settings/settings.service.js";
import { storageAdapter } from "../uploads/storage.adapter.js";

const ALLOWED_ENQUIRY_EXTS = new Set([
  ".pdf",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".dxf",
  ".dwg",
  ".step",
  ".stp",
]);

const EnquiryItemInputSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().nullable().optional(),
  qty: z.number().int().min(1).max(99999),
  note: z.string().max(500).optional(),
});

const EnquirySubmitSchema = z.object({
  type: z.enum(["QUOTE", "CUSTOM_DEVELOPMENT", "GENERAL"]).default("QUOTE"),
  contactName: z.string().min(2, "Name is required").max(120),
  companyName: z.string().max(160).optional().default(""),
  phone: z.string().min(7, "Phone number is required").max(30),
  email: z.union([z.string().email("Invalid email address"), z.literal("")]).optional().default(""),
  city: z.string().max(100).optional().default(""),
  message: z.string().max(4000).optional().default(""),
  website: z.string().optional().default(""),
  items: z.array(EnquiryItemInputSchema).optional().default([]),
  customSpecs: z
    .object({
      partApplication: z.string().max(300).optional(),
      dimensions: z.string().max(300).optional(),
      material: z.string().max(300).optional(),
      hardness: z.string().max(200).optional(),
      operatingConditions: z.string().max(500).optional(),
      quantity: z.string().max(200).optional(),
      qualityDocuments: z.string().max(300).optional(),
    })
    .optional(),
});

const CartItemInputSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().nullable().optional(),
  qty: z.number().int().min(1).max(99999),
  note: z.string().max(500).optional(),
});

const CartItemDtoSchema = z.object({
  key: z.string(),
  productId: z.string(),
  productSlug: z.string(),
  productName: z.string(),
  variantId: z.string().nullable(),
  sku: z.string(),
  printedCode: z.string().nullable(),
  typeLabel: z.string(),
  loadKg: z.number().nullable(),
  wheelDiameterMm: z.number().nullable(),
  imageUrl: z.string().nullable(),
  qty: z.number(),
  note: z.string(),
});

const EnquiryFileDtoSchema = z.object({
  name: z.string(),
  url: z.string(),
  size: z.number(),
});

const QuotationTotalsDtoSchema = z.object({
  subtotal: z.number(),
  gstRate: z.number(),
  cgstRate: z.number(),
  sgstRate: z.number(),
  cgst: z.number(),
  sgst: z.number(),
  totalGst: z.number(),
  grandTotal: z.number(),
});

function generateRef(prefix: string) {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `${prefix}-${y}${m}-${rand}`;
}

function parseEnquiryFiles(val: unknown): Array<{ name: string; url: string; size: number }> {
  if (!Array.isArray(val)) return [];
  return val
    .filter((f): f is { name: string; url: string; size: number } =>
      Boolean(f && typeof f === "object" && "url" in f && "name" in f)
    )
    .map((f) => ({
      name: String(f.name),
      url: String(f.url),
      size: Number(f.size || 0),
    }));
}

export async function registerEnquiryRoutes(app: FastifyInstance): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>();

  // Public / Guest or Customer Enquiry submission (JSON or multipart)
  r.post(
    "/api/v1/public/enquiries",
    {
      config: {
        rateLimit: { max: 15, timeWindow: "1 minute" },
      },
      schema: {
        tags: ["Public"],
        summary: "Submit a quote, custom PU development, or general contact enquiry",
        response: {
          201: z.object({
            id: z.string(),
            ref: z.string(),
            status: z.enum(["NEW", "IN_REVIEW", "QUOTED", "CLOSED"]),
          }),
          400: ErrorResponseSchema,
          429: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      let payload: unknown;
      const uploadedFiles: Array<{ name: string; url: string; size: number }> = [];

      if (req.isMultipart()) {
        let rawJson: string | null = null;
        let fileCount = 0;

        for await (const part of req.parts()) {
          if (part.type === "field") {
            if (part.fieldname === "payload") {
              rawJson = String(part.value);
            }
          } else if (part.type === "file") {
            if (fileCount >= 3) {
              // drain stream
              await part.toBuffer();
              continue;
            }
            const buf = await part.toBuffer();
            if (buf.length === 0) continue;
            if (buf.length > 10 * 1024 * 1024) {
              throw new AppError(400, "FILE_TOO_LARGE", `File ${part.filename} exceeds 10 MB limit.`);
            }
            const ext = path.extname(part.filename || "").toLowerCase();
            if (!ALLOWED_ENQUIRY_EXTS.has(ext)) {
              throw new AppError(400, "INVALID_FILE_TYPE", `Unsupported file format: ${part.filename}`);
            }
            const saved = await storageAdapter.save("enquiries", part.filename || `attachment${ext}`, buf);
            uploadedFiles.push({
              name: part.filename,
              url: saved.relativePath,
              size: buf.length,
            });
            fileCount++;
          }
        }

        if (!rawJson) {
          throw new AppError(400, "INVALID_PAYLOAD", "Invalid form payload.");
        }
        try {
          payload = JSON.parse(rawJson);
        } catch {
          throw new AppError(400, "INVALID_JSON", "Malformed JSON payload.");
        }
      } else {
        payload = req.body;
      }

      const parsed = EnquirySubmitSchema.safeParse(payload);
      if (!parsed.success) {
        const flat = parsed.error.flatten().fieldErrors;
        const fieldErrors: Record<string, string[]> = {};
        for (const [k, v] of Object.entries(flat)) {
          if (v) fieldErrors[k] = v;
        }
        throw new AppError(400, "VALIDATION_ERROR", "Validation failed", fieldErrors);
      }

      const data = parsed.data;
      if (data.website && data.website.trim().length > 0) {
        return reply.status(201).send({ id: "honeypot", ref: "RECEIVED", status: "NEW" as const });
      }

      const customer = readOptionalCustomer(req);
      const sessionCustomer = customer
        ? await prisma.user.findUnique({
            where: { id: customer.id },
            select: { id: true, isDemo: true },
          })
        : null;

      let combinedMessage = data.message.trim();
      if (data.type === "CUSTOM_DEVELOPMENT" && data.customSpecs) {
        const specLines = Object.entries(data.customSpecs)
          .filter(([, val]) => val && val.trim().length > 0)
          .map(([k, val]) => `${k}: ${val}`);
        if (specLines.length > 0) {
          combinedMessage = [specLines.join("\n"), combinedMessage]
            .filter(Boolean)
            .join("\n\nAdditional Notes:\n");
        }
      }

      const validItems: Array<{
        productId: string;
        variantId: string | null;
        qty: number;
        note: string;
      }> = [];

      if (data.items.length > 0) {
        const productIds = Array.from(new Set(data.items.map((i) => i.productId)));
        const existingProducts = await prisma.product.findMany({
          where: { id: { in: productIds } },
          select: { id: true },
        });
        const validProductSet = new Set(existingProducts.map((p) => p.id));

        for (const item of data.items) {
          if (!validProductSet.has(item.productId)) continue;
          validItems.push({
            productId: item.productId,
            variantId: item.variantId ?? null,
            qty: item.qty,
            note: item.note ?? "",
          });
        }
      }

      const ref = generateRef(data.type === "CUSTOM_DEVELOPMENT" ? "PU" : "ENQ");

      const created = await prisma.enquiry.create({
        data: {
          ref,
          type: data.type,
          status: "NEW",
          isDemo: Boolean(sessionCustomer?.isDemo),
          userId: sessionCustomer?.id ?? null,
          contactName: data.contactName.trim(),
          companyName: data.companyName.trim(),
          phone: data.phone.trim(),
          email: data.email.trim().toLowerCase(),
          city: data.city.trim(),
          message: combinedMessage,
          files: uploadedFiles,
          items: validItems.length > 0 ? { create: validItems } : undefined,
        },
      });

      return reply.status(201).send({
        id: created.id,
        ref: created.ref,
        status: created.status,
      });
    }
  );

  // Customer Quote Cart
  r.get(
    "/api/v1/customer/quote-cart",
    {
      schema: {
        tags: ["Customer"],
        summary: "Fetch saved quote cart items for signed-in customer",
        response: {
          200: z.object({ items: z.array(CartItemDtoSchema) }),
          401: ErrorResponseSchema,
        },
      },
    },
    async (req) => {
      const customer = await requireCustomer(req);
      const rows = await prisma.quoteCartItem.findMany({
        where: { userId: customer.id },
        include: {
          product: { include: { images: { orderBy: { order: "asc" }, take: 1 } } },
          variant: true,
        },
        orderBy: { createdAt: "asc" },
      });

      return {
        items: rows.map((row) => ({
          key: row.variantId || row.productId,
          productId: row.productId,
          productSlug: row.product.slug,
          productName: row.product.name,
          variantId: row.variantId,
          sku: row.variant?.sku ?? "CUSTOM",
          printedCode: row.variant?.printedCode ?? null,
          typeLabel: row.variant
            ? VARIANT_TYPE_LABELS[row.variant.type] ?? row.variant.type
            : "Custom",
          loadKg: row.variant?.loadKg ?? null,
          wheelDiameterMm: row.variant?.wheelDiameterMm ?? null,
          imageUrl: row.product.images[0]?.url ?? null,
          qty: row.qty,
          note: row.note,
        })),
      };
    }
  );

  r.post(
    "/api/v1/customer/quote-cart",
    {
      schema: {
        tags: ["Customer"],
        summary: "Add or upsert a quote cart item for signed-in customer",
        body: CartItemInputSchema,
        response: {
          200: z.object({ ok: z.literal(true) }),
          400: ErrorResponseSchema,
          401: ErrorResponseSchema,
        },
      },
    },
    async (req) => {
      const customer = await requireCustomer(req);
      const { productId, variantId, qty, note } = req.body;

      const existing = await prisma.quoteCartItem.findFirst({
        where: {
          userId: customer.id,
          productId,
          variantId: variantId ?? null,
        },
      });

      if (existing) {
        await prisma.quoteCartItem.update({
          where: { id: existing.id },
          data: { qty, note: note ?? existing.note },
        });
      } else {
        await prisma.quoteCartItem.create({
          data: {
            userId: customer.id,
            productId,
            variantId: variantId ?? null,
            qty,
            note: note ?? "",
          },
        });
      }

      return { ok: true as const };
    }
  );

  r.patch(
    "/api/v1/customer/quote-cart",
    {
      schema: {
        tags: ["Customer"],
        summary: "Update quantity or note on a saved quote cart item",
        body: CartItemInputSchema,
        response: {
          200: z.object({ ok: z.literal(true) }),
          400: ErrorResponseSchema,
          401: ErrorResponseSchema,
        },
      },
    },
    async (req) => {
      const customer = await requireCustomer(req);
      const { productId, variantId, qty, note } = req.body;
      await prisma.quoteCartItem.updateMany({
        where: {
          userId: customer.id,
          productId,
          variantId: variantId ?? null,
        },
        data: {
          qty,
          ...(note !== undefined ? { note } : {}),
        },
      });
      return { ok: true as const };
    }
  );

  r.delete(
    "/api/v1/customer/quote-cart",
    {
      schema: {
        tags: ["Customer"],
        summary: "Remove an item or clear all items in customer quote cart",
        body: z.object({
          clearAll: z.boolean().optional(),
          productId: z.string().optional(),
          variantId: z.string().nullable().optional(),
        }),
        response: {
          200: z.object({ ok: z.literal(true) }),
          400: ErrorResponseSchema,
          401: ErrorResponseSchema,
        },
      },
    },
    async (req) => {
      const customer = await requireCustomer(req);
      if (req.body.clearAll) {
        await prisma.quoteCartItem.deleteMany({ where: { userId: customer.id } });
        return { ok: true as const };
      }
      if (!req.body.productId) {
        throw new AppError(400, "MISSING_PRODUCT_ID", "productId is required.");
      }
      await prisma.quoteCartItem.deleteMany({
        where: {
          userId: customer.id,
          productId: req.body.productId,
          variantId: req.body.variantId ?? null,
        },
      });
      return { ok: true as const };
    }
  );

  // Customer My Enquiries
  r.get(
    "/api/v1/customer/enquiries",
    {
      schema: {
        tags: ["Customer"],
        summary: "List enquiries and sent quotations belonging to signed-in customer",
        querystring: PaginationQuerySchema,
        response: {
          200: z.object({
            items: z.array(
              z.object({
                id: z.string(),
                ref: z.string(),
                type: z.enum(["QUOTE", "CUSTOM_DEVELOPMENT", "GENERAL"]),
                status: z.enum(["NEW", "IN_REVIEW", "QUOTED", "CLOSED"]),
                message: z.string(),
                createdAt: z.string(),
                items: z.array(
                  z.object({
                    id: z.string(),
                    qty: z.number(),
                    note: z.string(),
                    productName: z.string(),
                    modelCode: z.string(),
                  })
                ),
                quotations: z.array(
                  z.object({
                    id: z.string(),
                    ref: z.string(),
                    gstRate: z.number(),
                    validUntil: z.string().nullable(),
                    createdAt: z.string(),
                    totals: QuotationTotalsDtoSchema,
                  })
                ),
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
    async (req) => {
      const customer = await requireCustomer(req);
      const { page, pageSize } = req.query;

      const all = await prisma.enquiry.findMany({
        where: {
          OR: [
            { userId: customer.id },
            ...(customer.email ? [{ email: customer.email.toLowerCase() }] : []),
          ],
        },
        include: {
          items: { include: { product: true, variant: true } },
          quotations: {
            where: { status: "SENT" },
            include: { lines: true },
            orderBy: { createdAt: "desc" },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      const mapped = all.map((enq) => ({
        id: enq.id,
        ref: enq.ref,
        type: enq.type,
        status: enq.status,
        message: enq.message,
        createdAt: enq.createdAt.toISOString(),
        items: enq.items.map((item) => ({
          id: item.id,
          qty: item.qty,
          note: item.note,
          productName: item.product.name,
          modelCode: item.variant?.printedCode || item.variant?.sku || "Custom",
        })),
        quotations: enq.quotations.map((q) => ({
          id: q.id,
          ref: q.ref,
          gstRate: q.gstRate,
          validUntil: q.validUntil ? q.validUntil.toISOString() : null,
          createdAt: q.createdAt.toISOString(),
          totals: calculateQuotationTotals(q.lines, q.gstRate),
        })),
      }));

      return paginateSlice(mapped, page, pageSize);
    }
  );

  // Admin Enquiries List
  r.get(
    "/api/v1/admin/enquiries",
    {
      schema: {
        tags: ["Admin"],
        summary: "List enquiries for admin inbox with server-side filters",
        querystring: PaginationQuerySchema.extend({
          pageSize: z.coerce.number().int().min(1).max(200).default(100),
          status: z.enum(["ALL", "NEW", "IN_REVIEW", "QUOTED", "CLOSED"]).optional().default("ALL"),
          type: z.enum(["ALL", "QUOTE", "CUSTOM_DEVELOPMENT", "GENERAL"]).optional().default("ALL"),
          q: z.string().optional(),
        }),
        response: {
          200: z.object({
            items: z.array(
              z.object({
                id: z.string(),
                ref: z.string(),
                type: z.enum(["QUOTE", "CUSTOM_DEVELOPMENT", "GENERAL"]),
                status: z.enum(["NEW", "IN_REVIEW", "QUOTED", "CLOSED"]),
                isDemo: z.boolean(),
                contactName: z.string(),
                companyName: z.string(),
                phone: z.string(),
                email: z.string(),
                city: z.string(),
                itemCount: z.number(),
                quotationCount: z.number(),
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
      const { status, type, q, page, pageSize } = req.query;

      const enquiries = await prisma.enquiry.findMany({
        include: {
          _count: { select: { items: true, quotations: true } },
        },
        orderBy: { createdAt: "desc" },
      });

      let rows = enquiries.map((e) => ({
        id: e.id,
        ref: e.ref,
        type: e.type,
        status: e.status,
        isDemo: e.isDemo,
        contactName: e.contactName,
        companyName: e.companyName,
        phone: e.phone,
        email: e.email,
        city: e.city,
        itemCount: e._count.items,
        quotationCount: e._count.quotations,
        createdAt: e.createdAt.toISOString(),
      }));

      if (status !== "ALL") rows = rows.filter((x) => x.status === status);
      if (type !== "ALL") rows = rows.filter((x) => x.type === type);
      if (q && q.trim()) {
        const ql = q.trim().toLowerCase();
        rows = rows.filter(
          (x) =>
            x.ref.toLowerCase().includes(ql) ||
            x.contactName.toLowerCase().includes(ql) ||
            x.companyName.toLowerCase().includes(ql) ||
            x.phone.toLowerCase().includes(ql)
        );
      }

      return paginateSlice(rows, page, pageSize);
    }
  );

  // Admin Single Enquiry Detail (with signed attachment URLs)
  r.get(
    "/api/v1/admin/enquiries/:id",
    {
      schema: {
        tags: ["Admin"],
        summary: "Get enquiry details including items, quotations, and signed file URLs",
        params: z.object({ id: z.string() }),
        response: {
          200: z.object({
            enquiry: z.object({
              id: z.string(),
              ref: z.string(),
              type: z.enum(["QUOTE", "CUSTOM_DEVELOPMENT", "GENERAL"]),
              status: z.enum(["NEW", "IN_REVIEW", "QUOTED", "CLOSED"]),
              isDemo: z.boolean(),
              contactName: z.string(),
              companyName: z.string(),
              phone: z.string(),
              email: z.string(),
              city: z.string(),
              message: z.string(),
              internalNotes: z.string(),
              files: z.array(EnquiryFileDtoSchema),
              createdAt: z.string(),
              items: z.array(
                z.object({
                  id: z.string(),
                  qty: z.number(),
                  note: z.string(),
                  productName: z.string(),
                  productSlug: z.string(),
                  modelCode: z.string(),
                })
              ),
              quotations: z.array(
                z.object({
                  id: z.string(),
                  ref: z.string(),
                  status: z.enum(["DRAFT", "SENT"]),
                  createdAt: z.string(),
                })
              ),
            }),
          }),
          401: ErrorResponseSchema,
          404: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      await requireAdmin(req, reply);
      const env = getEnv();
      const enquiry = await prisma.enquiry.findUnique({
        where: { id: req.params.id },
        include: {
          items: { include: { product: true, variant: true } },
          quotations: { orderBy: { createdAt: "desc" } },
        },
      });
      if (!enquiry) {
        throw new AppError(404, "NOT_FOUND", "Enquiry not found.");
      }

      const rawFiles = parseEnquiryFiles(enquiry.files);
      const signedFiles = rawFiles.map((f) => ({
        name: f.name,
        size: f.size,
        url: f.url.startsWith("/files/enquiries/")
          ? createSignedFileUrl(f.url, env.signedFileSecret, 300)
          : f.url,
      }));

      return {
        enquiry: {
          id: enquiry.id,
          ref: enquiry.ref,
          type: enquiry.type,
          status: enquiry.status,
          isDemo: enquiry.isDemo,
          contactName: enquiry.contactName,
          companyName: enquiry.companyName,
          phone: enquiry.phone,
          email: enquiry.email,
          city: enquiry.city,
          message: enquiry.message,
          internalNotes: enquiry.internalNotes,
          files: signedFiles,
          createdAt: enquiry.createdAt.toISOString(),
          items: enquiry.items.map((item) => ({
            id: item.id,
            qty: item.qty,
            note: item.note,
            productName: item.product.name,
            productSlug: item.product.slug,
            modelCode: item.variant?.printedCode || item.variant?.sku || "Custom",
          })),
          quotations: enquiry.quotations.map((q) => ({
            id: q.id,
            ref: q.ref,
            status: q.status,
            createdAt: q.createdAt.toISOString(),
          })),
        },
      };
    }
  );

  // Admin Update Enquiry Status / Notes
  r.patch(
    "/api/v1/admin/enquiries/:id",
    {
      schema: {
        tags: ["Admin"],
        summary: "Update enquiry status and internal notes",
        params: z.object({ id: z.string() }),
        body: z.object({
          status: z.enum(["NEW", "IN_REVIEW", "QUOTED", "CLOSED"]).optional(),
          internalNotes: z.string().max(4000).optional(),
        }),
        response: {
          200: z.object({
            ok: z.literal(true),
            enquiry: z.object({
              id: z.string(),
              status: z.enum(["NEW", "IN_REVIEW", "QUOTED", "CLOSED"]),
              internalNotes: z.string(),
            }),
          }),
          401: ErrorResponseSchema,
          404: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      const admin = await requireAdmin(req, reply);
      const { id } = req.params;
      const updated = await prisma.enquiry.update({
        where: { id },
        data: {
          ...(req.body.status ? { status: req.body.status } : {}),
          ...(req.body.internalNotes !== undefined
            ? { internalNotes: req.body.internalNotes }
            : {}),
        },
      });

      await recordAuditLog({
        userId: admin.id,
        action: "UPDATE_ENQUIRY",
        entityType: "Enquiry",
        entityId: updated.id,
        summary: `Updated enquiry ${updated.ref} (${updated.status})`,
      });

      return {
        ok: true as const,
        enquiry: {
          id: updated.id,
          status: updated.status,
          internalNotes: updated.internalNotes,
        },
      };
    }
  );

  // Admin Convert Enquiry -> Draft Quotation
  r.post(
    "/api/v1/admin/enquiries/:id/convert",
    {
      schema: {
        tags: ["Admin"],
        summary: "Convert an enquiry into a draft quotation",
        params: z.object({ id: z.string() }),
        response: {
          201: z.object({ quotationId: z.string(), ref: z.string() }),
          401: ErrorResponseSchema,
          404: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      const admin = await requireAdmin(req, reply);
      const { id } = req.params;

      const [enquiry, settings] = await Promise.all([
        prisma.enquiry.findUnique({
          where: { id },
          include: {
            items: { include: { product: true, variant: true } },
          },
        }),
        getCompanySettingsDto(),
      ]);

      if (!enquiry) {
        throw new AppError(404, "NOT_FOUND", "Enquiry not found.");
      }

      const ref = generateRef("QT");
      const validUntil = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000);

      const quotation = await prisma.$transaction(async (tx) => {
        const q = await tx.quotation.create({
          data: {
            ref,
            enquiryId: enquiry.id,
            isDemo: enquiry.isDemo,
            customerName: enquiry.contactName,
            customerCompany: enquiry.companyName,
            customerPhone: enquiry.phone,
            customerEmail: enquiry.email,
            customerCity: enquiry.city,
            status: "DRAFT",
            validUntil,
            gstRate: settings.defaultGstRate,
            notes: "",
            lines: {
              create:
                enquiry.items.length > 0
                  ? enquiry.items.map((item, idx) => ({
                      variantId: item.variantId,
                      sku: item.variant?.printedCode || item.variant?.sku || "CUSTOM",
                      description: `${item.product.name}${item.note ? ` (${item.note})` : ""}`,
                      qty: item.qty,
                      unitPrice: 0,
                      order: idx + 1,
                    }))
                  : [
                      {
                        sku: "CUSTOM",
                        description: enquiry.message.slice(0, 180) || "Custom Enquiry Item",
                        qty: 1,
                        unitPrice: 0,
                        order: 1,
                      },
                    ],
            },
          },
        });

        await tx.enquiry.update({
          where: { id: enquiry.id },
          data: { status: "IN_REVIEW" },
        });

        return q;
      });

      await recordAuditLog({
        userId: admin.id,
        action: "CONVERT_ENQUIRY_TO_QUOTATION",
        entityType: "Quotation",
        entityId: quotation.id,
        summary: `Converted enquiry ${enquiry.ref} into draft quotation ${quotation.ref}`,
      });

      return reply.status(201).send({ quotationId: quotation.id, ref: quotation.ref });
    }
  );
}
