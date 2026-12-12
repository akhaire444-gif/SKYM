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
} as const;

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

/**
 * UI-only live preview helper for the Quotation Builder; authoritative totals
 * are always computed and persisted by the backend on save.
 */
export function previewQuotationTotals(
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
