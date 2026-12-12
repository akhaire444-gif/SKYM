# SKYM TECH SOLUTIONS — Casters, Wheels, Trolleys & Industrial PU Components

B2B product catalogue, Request-for-Quote (RFQ), customer enquiry tracking, and admin quotation portal built for **SKYM TECH SOLUTIONS** (Bhosari, Haveli, Pune – 411039).

All product families, model codes, specifications, company details, and product imagery are sourced strictly from `/compressed-2mb-SKYM_TECH_SOLUTIONS_Casters_Trolleys_Catalogue_Final-combined.pdf` (`data/catalogue.json`), with source anomalies logged in [docs/data-issues.md](./docs/data-issues.md).

---

## Tech Stack

- **Framework**: Next.js 15 (App Router) + TypeScript + Tailwind CSS
- **Database & ORM**: Prisma ORM (`sqlite` for local development; PostgreSQL-ready schema)
- **Authentication**: Auth.js (`next-auth` v5) Credentials provider with `bcryptjs` password hashing and server-side `ADMIN` / `CUSTOMER` role guards
- **Validation & Forms**: Zod + React Hook Form
- **PDF Generation**: `@react-pdf/renderer` (per-product technical spec sheets + GST quotations with CGST/SGST split)
- **Testing & Quality**: Vitest (unit/schema), Playwright + `@axe-core/playwright` (E2E, responsive 360/768/1280px, WCAG 2.1 AA), Lighthouse

---

## Quick Start (Local Development)

1. **Install dependencies**:
   ```powershell
   pnpm install
   ```
   *(If `pnpm` is not directly on `PATH`, run via `corepack pnpm install`.)*

2. **Configure environment variables**:
   Copy `.env.example` to `.env` and set strong secrets:
   ```powershell
   Copy-Item .env.example .env
   ```
   Key variables in `.env`:
   - `DATABASE_URL="file:./dev.db"` (SQLite dev database relative to `prisma/`)
   - `AUTH_SECRET` — generate a 32+ character secret (`openssl rand -base64 32`)
   - `AUTH_URL="http://localhost:3000"`
   - `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` — used by `prisma/seed.ts` to upsert the admin account
   - `NEXT_PUBLIC_SITE_URL="http://localhost:3000"`

3. **Generate Prisma client, run migrations, and seed catalogue data**:
   ```powershell
   pnpm db:generate
   pnpm db:migrate
   pnpm db:seed
   ```
   The seed script (`prisma/seed.ts`) is idempotent and populates:
   - `10` categories, `5` series (`FY`, `ML`, `LY`, `GD`, `ZIGMA`)
   - `49` product families and `356` variants (`86` flagged `needsVerification`)
   - `CompanySettings` singleton (leaving `email`, `gstin`, and `quotationTerms` blank until entered in `/admin/settings`)
   - `ADMIN` user from `ADMIN_EMAIL` / `ADMIN_PASSWORD`

4. **Start the development or production server**:
   ```powershell
   pnpm dev
   ```
   Or build and start in production mode:
   ```powershell
   pnpm build
   pnpm start
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Verification & Test Commands

```powershell
pnpm typecheck   # tsc --noEmit
pnpm lint        # next lint
pnpm test        # Vitest unit & catalogue validation tests
pnpm build       # Production build
pnpm test:e2e    # Playwright E2E + Axe accessibility + responsive overflow suite
```

---

## Admin Account & Security Notes

- **Admin Portal**: `/admin` (protected at middleware/route and server-action/API levels for `role === "ADMIN"`).
- **Admin Creation**: Managed solely via environment variables (`ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`) in `prisma/seed.ts`. Never hard-code production passwords.
- **Role Guards & Audit Logging**: Every `/api/admin/*` route validates the server session role, validates input via Zod (`src/lib/admin-schemas.ts`), and writes mutations to `AuditLog` (`/admin/audit-log`).

---

## Production Deployment (PostgreSQL)

The Prisma schema (`prisma/schema.prisma`) uses standard PostgreSQL-compatible field types and enums:

1. Change `datasource db` `provider` in `prisma/schema.prisma` from `"sqlite"` to `"postgresql"`.
2. Point `DATABASE_URL` to your PostgreSQL connection string.
3. Generate and deploy migrations (`npx prisma migrate deploy`) and run `pnpm db:seed` with production `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `AUTH_SECRET`.
4. Ensure file uploads under `/public/uploads` are backed by persistent storage (or object storage) if deploying to an ephemeral filesystem.

---

## Owner Action Checklist (Items Required Before Going Live)

Every item below was omitted from the source catalogue PDF (`docs/data-issues.md`) and intentionally left blank or flagged rather than invented:

1. **Company Settings (`/admin/settings`)**:
   - **Email address** (publicly hidden and omitted from PDFs until populated)
   - **GSTIN** (omitted from quotation PDFs until populated)
   - **Quotation Terms & Conditions** (bank details, payment/delivery terms, warranty wording)
2. **Product Pricing**:
   - All products display `"Price on request"` publicly; enter unit prices per line item when generating quotations in `/admin/quotations/new`.
3. **Real Photography for PU Rollers (`/admin/products`)**:
   - Catalogue p. 2 used a third-party marketplace screenshot with UI overlays, which was excluded. Replace `/products/pu-rollers/placeholder.svg` with real studio/workshop photos of SKYM PU rollers.
4. **Verify Flagged Specs (`86` Variants in Admin Verification Queue)**:
   - Review products marked `needsVerification` in `/admin/products` (and detailed in `docs/data-issues.md`), specifically:
     - **Missing specification tables**: p. 12 `ML Grey Rubber Caster with Gold Rim`, p. 14 `ML Double Spring-Loaded` (`Plate Thickness`), p. 18 `FY Chrome-Plated TPR` (`Wheel Dia × Width` and `Top Plate Size`), p. 24 `FY Twin Caster` dimensions, p. 31 `GD Cast Iron Caster`, and p. 22 `Platform Hand Truck` row 3 zeroed dimensions.
     - **Probable source typos**: `31150TU` (`150x150`), `ML-1322` row 2 (`100 x 50` at 1000 kg), `ZIGMA Forged` 300 mm hole center (`120 x 6`), `5105-80` (`80 x 72`), `3131-100` duplicate code on 125 mm row, and `ZIGMA Spring-Loaded` slash ratings (`300/200`, `350/250`).
     - **Duplicate `29100YP–29200YP` codes** across p. 10 (`FY`) and p. 11 (`ML`) with differing dimensions/load ratings.
