import { z } from "zod";

export const SpecColumnInputSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  unit: z.string().default(""),
  order: z.number().int().min(1),
});

export const ImageInputSchema = z.object({
  url: z.string().min(1),
  alt: z.string().min(1),
  order: z.number().int().min(1),
  isPlaceholder: z.boolean().optional().default(false),
});

export const VariantInputSchema = z.object({
  id: z.string().optional(),
  sku: z.string().min(1),
  printedCode: z.string().nullable().optional(),
  codeIsGenerated: z.boolean().optional().default(false),
  type: z.enum([
    "SWIVEL",
    "FIXED",
    "BRAKE",
    "THREAD_SWIVEL",
    "THREAD_BRAKE",
    "STEM",
    "WHEEL",
    "OTHER",
  ]),
  wheelMaterial: z.string().default(""),
  wheelDiameterMm: z.number().int().positive().nullable().optional(),
  loadKg: z.number().int().positive().nullable().optional(),
  needsVerification: z.boolean().optional().default(false),
  verificationNote: z.string().nullable().optional(),
  specs: z.record(z.string(), z.unknown()).default({}),
  rawSpecs: z.record(z.string(), z.unknown()).default({}),
});

export const ProductUpsertSchema = z.object({
  name: z.string().min(2).max(200),
  slug: z
    .string()
    .min(2)
    .max(180)
    .regex(/^[a-z0-9-]+$/, "Slug must use lowercase letters, numbers, and hyphens"),
  categoryId: z.string().min(1),
  seriesId: z.string().nullable().optional(),
  seriesTags: z.array(z.string()).default([]),
  section: z.enum(["PU_COMPONENTS", "CASTERS_WHEELS_TROLLEYS"]).default("CASTERS_WHEELS_TROLLEYS"),
  description: z.string().min(1),
  features: z.array(z.string()).default([]),
  applications: z.array(z.string()).default([]),
  warrantyBadge: z.boolean().default(false),
  sourcePage: z.number().int().min(1).max(200),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("PUBLISHED"),
  seoTitle: z.string().nullable().optional(),
  seoDescription: z.string().nullable().optional(),
  images: z.array(ImageInputSchema).default([]),
  specColumns: z.array(SpecColumnInputSchema).min(1),
  variants: z.array(VariantInputSchema).min(1),
});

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
