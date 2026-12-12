import { z } from "zod";
import { VariantTypeEnum } from "./catalogue.schema.js";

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
  type: VariantTypeEnum,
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

export const CategoryDtoSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  description: z.string(),
  parentId: z.string().nullable(),
  order: z.number(),
  productCount: z.number().optional(),
});

export const SeriesDtoSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  productCount: z.number().optional(),
});

export const ProductImageDtoSchema = z.object({
  id: z.string(),
  url: z.string(),
  alt: z.string(),
  order: z.number(),
  isPlaceholder: z.boolean(),
});

export const SpecColumnDtoSchema = z.object({
  id: z.string(),
  key: z.string(),
  label: z.string(),
  unit: z.string(),
  order: z.number(),
});

export const VariantDtoSchema = z.object({
  id: z.string(),
  productId: z.string(),
  uniqueKey: z.string(),
  sku: z.string(),
  printedCode: z.string().nullable(),
  codeIsGenerated: z.boolean(),
  type: VariantTypeEnum,
  wheelMaterial: z.string(),
  wheelDiameterMm: z.number().nullable(),
  loadKg: z.number().nullable(),
  specs: z.record(z.string(), z.unknown()),
  rawSpecs: z.record(z.string(), z.unknown()),
  needsVerification: z.boolean(),
  verificationNote: z.string().nullable(),
});

export const ProductSummaryDtoSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  seriesId: z.string().nullable(),
  seriesTags: z.array(z.string()),
  categoryId: z.string(),
  section: z.enum(["PU_COMPONENTS", "CASTERS_WHEELS_TROLLEYS"]),
  description: z.string(),
  features: z.array(z.string()),
  applications: z.array(z.string()),
  warrantyBadge: z.boolean(),
  sourcePage: z.number(),
  status: z.enum(["DRAFT", "PUBLISHED"]),
  seoTitle: z.string().nullable(),
  seoDescription: z.string().nullable(),
  category: CategoryDtoSchema,
  series: SeriesDtoSchema.nullable(),
  images: z.array(ProductImageDtoSchema),
  variants: z.array(VariantDtoSchema),
});

export const ProductDetailDtoSchema = ProductSummaryDtoSchema.extend({
  specColumns: z.array(SpecColumnDtoSchema),
});
