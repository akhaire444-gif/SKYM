import type { DemoAccountDescriptor } from "@skym/shared-types";

export const COMPANY_DEFAULTS = {
  name: "SKYM TECH SOLUTIONS",
  subtitle: "Engineering • Trading • Consultancy",
  motto: "Innovate • Integrate • Elevate",
  slogan: "Go Easy – Move Easy",
  address:
    "Survey No. 15/2, Gulve Wasti, Opp. Goodwill Chemicals, Bhosari, Haveli, Pune – 411039",
  puMobile: "7083999044",
  castersMobile: "9226728199",
  puDisclaimer:
    "Product dimensions, hardness, material grade, load, speed and temperature limits are application-specific and must be confirmed before production.",
} as const;

export const CUSTOM_ENQUIRY_FIELDS = [
  {
    key: "partApplication",
    label: "Part / application",
    guidance: "Part name, part number and machine / application",
  },
  {
    key: "dimensions",
    label: "Dimensions",
    guidance: "OD × ID × length, shaft/bore, flange/profile details",
  },
  {
    key: "material",
    label: "Material",
    guidance: "PU type if known, or application-based material selection",
  },
  {
    key: "hardness",
    label: "Hardness",
    guidance: "Required Shore A, if specified",
  },
  {
    key: "operatingConditions",
    label: "Operating conditions",
    guidance: "Load, speed, temperature, oil/chemical exposure and environment",
  },
  {
    key: "quantity",
    label: "Quantity",
    guidance: "Prototype / trial / monthly requirement",
  },
  {
    key: "qualityDocuments",
    label: "Quality documents",
    guidance: "Inspection report / material certificate / PPAP requirements, if applicable",
  },
] as const;

export const VARIANT_TYPE_LABELS: Record<string, string> = {
  SWIVEL: "Swivel",
  FIXED: "Fixed",
  BRAKE: "Brake",
  THREAD_SWIVEL: "Thread Swivel",
  THREAD_BRAKE: "Thread Brake",
  STEM: "Stem",
  WHEEL: "Wheel",
  OTHER: "Standard / Custom",
};

/**
 * Static UI helper descriptors shown ONLY when /api/v1/public/meta returns { demoMode: true }.
 */
export const STATIC_DEMO_CUSTOMERS: readonly DemoAccountDescriptor[] = [
  {
    role: "CUSTOMER",
    roleLabel: "buyer",
    name: "Demo Customer One",
    email: "customer1.demo@skym.local",
    password: "Customer@Demo123",
  },
  {
    role: "CUSTOMER",
    roleLabel: "buyer",
    name: "Demo Customer Two",
    email: "customer2.demo@skym.local",
    password: "Customer@Demo123",
  },
] as const;

export const STATIC_DEMO_ADMINS: readonly DemoAccountDescriptor[] = [
  {
    role: "ADMIN",
    roleLabel: "owner",
    name: "Demo Admin",
    email: "admin.demo@skym.local",
    password: "Admin@Demo123",
  },
  {
    role: "ADMIN",
    roleLabel: "staff",
    name: "Demo Sales",
    email: "sales.demo@skym.local",
    password: "Sales@Demo123",
  },
] as const;

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
