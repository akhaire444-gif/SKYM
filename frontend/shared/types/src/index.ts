export type ProductSection = "PU_COMPONENTS" | "CASTERS_WHEELS_TROLLEYS";
export type ProductStatus = "DRAFT" | "PUBLISHED";
export type VariantType =
  | "SWIVEL"
  | "FIXED"
  | "BRAKE"
  | "THREAD_SWIVEL"
  | "THREAD_BRAKE"
  | "STEM"
  | "WHEEL"
  | "OTHER";

export type UserRole = "ADMIN" | "CUSTOMER";
export type EnquiryType = "QUOTE" | "CUSTOM_DEVELOPMENT" | "GENERAL";
export type EnquiryStatus = "NEW" | "IN_REVIEW" | "QUOTED" | "CLOSED";
export type QuotationStatus = "DRAFT" | "SENT";

export interface DemoAccountDescriptor {
  role: UserRole;
  roleLabel: string;
  name: string;
  email: string;
  password: string;
}

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
    fieldErrors?: Record<string, string[]>;
  };
}

export interface QuotationTotals {
  subtotal: number;
  gstRate: number;
  cgstRate: number;
  sgstRate: number;
  cgst: number;
  sgst: number;
  totalGst: number;
  grandTotal: number;
}
