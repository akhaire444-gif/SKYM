import { z } from "zod";

export const SpecColumnSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  unit: z.string(),
  order: z.number().int().positive(),
});

export const ProductImageSchema = z.object({
  url: z.string().min(1),
  alt: z.string().min(1),
  order: z.number().int().positive(),
  isPlaceholder: z.boolean().optional(),
});

export const VariantTypeEnum = z.enum([
  "SWIVEL",
  "FIXED",
  "BRAKE",
  "THREAD_SWIVEL",
  "THREAD_BRAKE",
  "STEM",
  "WHEEL",
  "OTHER",
]);

export const VariantSchema = z.object({
  uniqueKey: z.string().min(1),
  sku: z.string().min(1),
  printedCode: z.string().nullable(),
  codeIsGenerated: z.boolean(),
  type: VariantTypeEnum,
  wheelMaterial: z.string().min(1),
  wheelDiameterMm: z.number().int().positive().nullable(),
  loadKg: z.number().int().positive().nullable(),
  needsVerification: z.boolean(),
  verificationNote: z.string().nullable(),
  specs: z.record(z.string(), z.union([z.string(), z.boolean(), z.number()])),
  rawSpecs: z.record(z.string(), z.unknown()),
});

export const ProductSchema = z.object({
  slug: z.string().min(1),
  name: z.string().min(1),
  seriesCode: z.enum(["FY", "ML", "LY", "GD", "ZIGMA"]).nullable(),
  seriesTags: z.array(z.enum(["FY", "ML", "LY", "GD", "ZIGMA"])),
  categorySlug: z.string().min(1),
  section: z.enum(["PU_COMPONENTS", "CASTERS_WHEELS_TROLLEYS"]),
  description: z.string().min(1),
  features: z.array(z.string().min(1)).min(1),
  applications: z.array(z.string().min(1)).min(1),
  warrantyBadge: z.boolean(),
  sourcePage: z.number().int().min(2).max(31),
  status: z.enum(["DRAFT", "PUBLISHED"]),
  images: z.array(ProductImageSchema).min(1),
  specColumns: z.array(SpecColumnSchema).min(1),
  variants: z.array(VariantSchema).min(1),
});

export const CatalogueSchema = z.object({
  company: z.object({
    name: z.string().min(1),
    subtitle: z.string().min(1),
    motto: z.string().min(1),
    slogan: z.string().min(1),
    address: z.string().min(1),
    puMobile: z.string().min(1),
    castersMobile: z.string().min(1),
    puDisclaimer: z.string().min(1),
    customEnquiryFields: z.array(
      z.object({ field: z.string().min(1), guidance: z.string().min(1) })
    ),
  }),
  categories: z.array(
    z.object({
      slug: z.string().min(1),
      name: z.string().min(1),
      order: z.number().int().positive(),
      parentSlug: z.string().nullable(),
      description: z.string().min(1),
    })
  ),
  series: z.array(
    z.object({
      code: z.enum(["FY", "ML", "LY", "GD", "ZIGMA"]),
      name: z.string().min(1),
    })
  ),
  typoFixes: z.array(
    z.object({
      page: z.number().int(),
      printed: z.string(),
      corrected: z.string(),
      context: z.string(),
    })
  ),
  products: z.array(ProductSchema),
});

export type CatalogueData = z.infer<typeof CatalogueSchema>;
export type CatalogueProduct = z.infer<typeof ProductSchema>;
export type CatalogueVariant = z.infer<typeof VariantSchema>;
