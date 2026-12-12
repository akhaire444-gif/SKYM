# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: Next.js (App Router) + TypeScript, Tailwind CSS, Prisma ORM (SQLite dev / PostgreSQL-ready), Auth.js (Credentials), Zod, React Hook Form, `@react-pdf/renderer`, Vitest + Playwright (from project specification).

## Users

- **Primary**: Indian industrial buyers, procurement managers, OEM machinery designers, and plant maintenance engineers sourcing casters, wheels, trolleys, and custom polyurethane components (often browsing on mobile phones on the shop floor as well as desktop procurement terminals).
- **Internal Admin**: SKYM TECH SOLUTIONS staff managing the product catalogue, verifying flagged specifications, reviewing B2B enquiries, and preparing GST-compliant INR quotation PDFs.

## Product Purpose

Provide an authoritative, specification-driven B2B product catalogue and Request-for-Quote (RFQ) portal for **SKYM TECH SOLUTIONS** (Bhosari, Pune) with zero online payments—converting technical buyers through exact catalogue specifications, a data-backed Load Selector, custom PU drawing/sample enquiries, and end-to-end quotation tracking.

## Positioning

Grounded strictly in SKYM TECH SOLUTIONS' 31-page product catalogue (`compressed-2mb-SKYM_TECH_SOLUTIONS_Casters_Trolleys_Catalogue_Final-combined.pdf`): 49 product families and 356 variants across 10 categories and 5 series (`FY`, `ML`, `LY`, `GD`, `ZIGMA`), alongside custom-manufactured industrial polyurethane components quoted to customer drawings and samples.

## Operating Context

- Shop-floor maintenance engineers comparing wheel diameters, overall heights, top-plate hole spacings, and load capacities (`kg`) on mobile devices.
- Procurement engineers building multi-SKU RFQ lists, requesting formal INR quotations (with CGST/SGST breakdown), and downloading quotation PDFs.
- No public pricing (`"Price on request"`), no invented safety factors, and clear `"Warranty and test certificate given"` badges strictly on the 8 catalogue families that carry the printed guarantee.

## Capabilities and Constraints

- **Source of truth**: `data/catalogue.json` + `public/products/` extracted from the 31-page PDF. Every product and spec traces to `sourcePage`.
- **No invention**: Never fabricate SKUs, prices, GSTIN, email addresses, client logos, testimonials, response-time SLAs, or certifications. Blank `CompanySettings` fields remain hidden publicly and omitted from PDFs until entered by admin.
- **Anti-patterns (binding)**: No purple/blue gradients, no glassmorphism, no emoji icons, no identical soft-shadow SaaS cards, no centred-everything layouts, no fake stat strips or filler copy.
- **Visual anchors**: Sampled SKYM logo navy (`#07223F`) and orange (`#EE682B` for primary action only), warm-grey surfaces (`#F5F4F0`), Space Grotesk + IBM Plex Sans + JetBrains Mono (tabular-lining numerals), dense zebra-free spec tables with column-unit legends.

## Brand Commitments

- **Name**: SKYM TECH SOLUTIONS
- **Pillars**: Engineering • Trading • Consultancy
- **Motto / Slogan**: Innovate • Integrate • Elevate | "Go Easy – Move Easy"
- **Address**: Survey No. 15/2, Gulve Wasti, Opp. Goodwill Chemicals, Bhosari, Haveli, Pune – 411039
- **Mobiles**: `7083999044` (PU Components) and `9226728199` (Casters & Trolleys)
- **Assets**: `public/brand/skym-logo.webp`, 135 WebP product photos under `public/products/`, and neutral placeholder SVG for PU Rollers (`public/products/pu-rollers/placeholder.svg`).

## Evidence on Hand

- `data/catalogue.json` (49 families, 356 variants, Zod-validated)
- `docs/data-issues.md` (logged anomalies, duplicate SKUs, missing tables, and typo fixes)
- `docs/design-system.md` and 11 Stitch MCP screens (`stitch_screens/`)

## Product Principles

1. **Catalogue Fidelity Over Polish**: Never guess missing specs (`"Specifications on request"`), preserve printed codes verbatim, and surface verification flags in admin.
2. **Specification Tables First**: Dense, scannable, tabular-aligned engineering tables with explicit units beat marketing prose.
3. **Shop-Floor Mobile Readiness**: Minimum `44px` touch targets, sticky identifiers on horizontally scrollable tables, and crisp readability in bright/industrial conditions.
4. **Honest B2B Workflow**: `"Price on request"` everywhere publicly; real INR pricing and CGST/SGST calculation occur only inside admin-issued quotations.

## Accessibility & Inclusion

WCAG 2.2 AA compliance across all public, account, and admin routes, full keyboard operability for filters and tables, `prefers-reduced-motion` support, and >=44px touch targets.
