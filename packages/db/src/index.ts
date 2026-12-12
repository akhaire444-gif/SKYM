export { prisma } from "./client";
export { recordAuditLog } from "./audit";
export {
  Prisma,
  PrismaClient,
  ProductSection,
  ProductStatus,
  VariantType,
  UserRole,
  EnquiryType,
  EnquiryStatus,
  QuotationStatus,
} from "@prisma/client";
export type {
  Category,
  Series,
  Product,
  ProductImage,
  SpecColumn,
  Variant,
  User,
  QuoteCartItem,
  Enquiry,
  EnquiryItem,
  Quotation,
  QuotationLine,
  CompanySettings,
  AuditLog,
} from "@prisma/client";
