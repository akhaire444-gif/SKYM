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

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatVariantDisplayCode(variant: {
  sku: string;
  printedCode?: string | null;
  codeIsGenerated?: boolean;
}): string {
  if (variant.printedCode) return variant.printedCode;
  if (variant.codeIsGenerated) return "Code on request";
  return variant.sku;
}

export function calculateQuotationTotals(
  lines: Array<{ qty: number; unitPrice: number }>,
  gstRate: number
) {
  const subtotal = lines.reduce(
    (sum, line) => sum + Math.max(0, line.qty) * Math.max(0, line.unitPrice),
    0
  );
  const safeRate = Math.max(0, gstRate);
  const totalGst = (subtotal * safeRate) / 100;
  const cgst = totalGst / 2;
  const sgst = totalGst / 2;
  const grandTotal = subtotal + totalGst;
  return {
    subtotal: Number(subtotal.toFixed(2)),
    gstRate: safeRate,
    cgstRate: Number((safeRate / 2).toFixed(2)),
    sgstRate: Number((safeRate / 2).toFixed(2)),
    cgst: Number(cgst.toFixed(2)),
    sgst: Number(sgst.toFixed(2)),
    totalGst: Number(totalGst.toFixed(2)),
    grandTotal: Number(grandTotal.toFixed(2)),
  };
}
