# Migration Map: Split Backend & Frontend (`skym/`)

Branch: `refactor/split-backend-frontend`  
Status: **STEP M1 Audit Complete — Pending Approval before STEP M2**

---

## 1. Inventory Summary

### 1.1 Server Actions
- **0 `"use server"` directives** in `apps/web` or `apps/admin`. All mutations currently execute inside Next.js Route Handlers (`src/app/api/...`).

### 1.2 Direct Database / Prisma Accesses (Must Leave Frontend)
1. **Shared packages**:
   - `packages/db/*` — Prisma client, `schema.prisma`, migrations, `seed.ts`, `seed-demo.ts`, `clear-demo.ts`, `audit.ts`.
   - `packages/catalogue/src/queries.ts` — Direct `prisma.*` catalogue & settings queries imported by RSC pages and API routes in both `apps/web` and `apps/admin`.
2. **`apps/web` Server Components & Metadata**:
   - `apps/web/src/app/(site)/layout.tsx` (`getCompanySettings`, `isDemoModeEnabled`)
   - `apps/web/src/app/(site)/page.tsx` (`getCategoriesWithCounts`, `getCompanySettings`, `getProductBySlug`, `prisma.variant.count`)
   - `apps/web/src/app/(site)/products/page.tsx` (`getCategoriesWithCounts`, `getFilterFacetOptions`, `getSeriesWithCounts`, `queryPublishedProducts`)
   - `apps/web/src/app/(site)/products/[slug]/page.tsx` (`getProductBySlug`, `getRelatedProducts`)
   - `apps/web/src/app/(site)/categories/[slug]/page.tsx` (`prisma.category.findUnique`, `getCategoriesWithCounts`, `getFilterFacetOptions`, `getSeriesWithCounts`, `queryPublishedProducts`)
   - `apps/web/src/app/(site)/load-selector/page.tsx` (`getFilterFacetOptions`, `queryMatchingVariantsForLoad`)
   - `apps/web/src/app/(site)/about/page.tsx` (`getCompanySettings`)
   - `apps/web/src/app/(site)/contact/page.tsx` (`getCompanySettings`)
   - `apps/web/src/app/(account)/layout.tsx` (`getCompanySettings`, `isDemoModeEnabled`)
   - `apps/web/src/app/(account)/forgot-password/page.tsx` (`getCompanySettings`)
   - `apps/web/src/app/(account)/login/page.tsx` (`auth`, `DEMO_ACCOUNTS`, `isDemoModeEnabled`)
   - `apps/web/src/app/(account)/my-enquiries/page.tsx` (`auth`, `prisma.enquiry.findMany`)
   - `apps/web/src/app/sitemap.ts` (`prisma.category.findMany`, `prisma.product.findMany`)
3. **`apps/web` Route Handlers & Auth**:
   - `apps/web/src/lib/auth.ts` (NextAuth customer auth, `prisma.user`, `skym_web_session`)
   - `apps/web/src/app/api/auth/[...nextauth]/route.ts`
   - `apps/web/src/app/api/auth/register/route.ts` (`prisma.user`, `prisma.enquiry`)
   - `apps/web/src/app/api/enquiries/route.ts` (`prisma.user`, `prisma.product`, `prisma.enquiry`, disk upload to `public/uploads/enquiries`)
   - `apps/web/src/app/api/quote-cart/route.ts` (`prisma.quoteCartItem`)
   - `apps/web/src/app/api/products/[slug]/spec-pdf/route.tsx` (`getProductBySlug`, `getCompanySettings`, `@skym/pdf`)
   - `apps/web/src/app/api/quotations/[id]/pdf/route.tsx` (`prisma.quotation`, `getCompanySettings`, `@skym/pdf`)
4. **`apps/admin` Server Components**:
   - `apps/admin/src/app/(console)/layout.tsx` (`requireAdmin`, `isDemoModeEnabled`)
   - `apps/admin/src/app/login/page.tsx` (`DEMO_ACCOUNTS`, `isDemoModeEnabled`)
   - `apps/admin/src/app/(console)/page.tsx` (`prisma.enquiry`, `prisma.variant`, `prisma.enquiryItem`, `prisma.product`)
   - `apps/admin/src/app/(console)/products/page.tsx` (`prisma.product`, `prisma.variant`)
   - `apps/admin/src/app/(console)/products/new/page.tsx` (`prisma.category`, `prisma.series`)
   - `apps/admin/src/app/(console)/products/[id]/page.tsx` (`prisma.product`, `prisma.category`, `prisma.series`, `prisma.variant`)
   - `apps/admin/src/app/(console)/categories/page.tsx` (`prisma.category`, `prisma.series`)
   - `apps/admin/src/app/(console)/enquiries/page.tsx` (`prisma.enquiry`)
   - `apps/admin/src/app/(console)/enquiries/[id]/page.tsx` (`prisma.enquiry`)
   - `apps/admin/src/app/(console)/quotations/page.tsx` (`prisma.quotation`)
   - `apps/admin/src/app/(console)/quotations/new/page.tsx` (`prisma.variant`, `getCompanySettings`)
   - `apps/admin/src/app/(console)/quotations/[id]/page.tsx` (`prisma.quotation`, `prisma.variant`, `getCompanySettings`)
   - `apps/admin/src/app/(console)/customers/page.tsx` (`prisma.user`, `prisma.enquiry`)
   - `apps/admin/src/app/(console)/settings/page.tsx` (`getCompanySettings`)
   - `apps/admin/src/app/(console)/audit-log/page.tsx` (`prisma.auditLog`)
5. **`apps/admin` Route Handlers & Auth**:
   - `apps/admin/src/lib/auth.ts` (NextAuth admin auth, `prisma.user`, `prisma.companySettings`, TOTP, 8h idle timeout, `skym_admin_session`)
   - `apps/admin/src/app/api/auth/[...nextauth]/route.ts`
   - `apps/admin/src/app/api/admin/categories/route.ts` (`prisma.category`, `recordAuditLog`)
   - `apps/admin/src/app/api/admin/series/route.ts` (`prisma.series`, `recordAuditLog`)
   - `apps/admin/src/app/api/admin/products/route.ts` (`prisma.product`, `prisma.series`, `recordAuditLog`)
   - `apps/admin/src/app/api/admin/products/[id]/route.ts` (`prisma.product`, `prisma.variant`, `recordAuditLog`)
   - `apps/admin/src/app/api/admin/products/bulk/route.ts` (`prisma.product`, `recordAuditLog`)
   - `apps/admin/src/app/api/admin/enquiries/[id]/route.ts` (`prisma.enquiry`, `recordAuditLog`)
   - `apps/admin/src/app/api/admin/enquiries/[id]/convert/route.ts` (`prisma.enquiry`, `prisma.quotation`, `getCompanySettings`, `recordAuditLog`)
   - `apps/admin/src/app/api/admin/quotations/route.ts` (`prisma.quotation`, `prisma.enquiry`, `recordAuditLog`)
   - `apps/admin/src/app/api/admin/quotations/[id]/route.ts` (`prisma.quotation`, `prisma.enquiry`, `recordAuditLog`)
   - `apps/admin/src/app/api/admin/settings/route.ts` (`prisma.companySettings`, `recordAuditLog`)
   - `apps/admin/src/app/api/admin/upload/route.ts` (writes to `public/uploads/products` in both apps)
   - `apps/admin/src/app/api/quotations/[id]/pdf/route.tsx` (`prisma.quotation`, `getCompanySettings`, `@skym/pdf`)

### 1.3 Environment Variables Inventory
| Current Var | Current Location | Target Location & Notes |
|---|---|---|
| `DATABASE_URL` | `.env`, `packages/db/.env` | `backend/.env` only (`file:./dev.db` / PostgreSQL URL) |
| `AUTH_SECRET` | `.env` | `backend/.env` (`CUSTOMER_SESSION_SECRET`) — removed from frontends |
| `ADMIN_AUTH_SECRET` | `.env` | `backend/.env` (`ADMIN_SESSION_SECRET`) — removed from frontends |
| `AUTH_URL` | `.env` | Removed (NextAuth replaced by backend session cookies + `PUBLIC_ORIGIN` / relative URLs) |
| `ADMIN_AUTH_URL` | `.env` | Removed |
| `NEXT_PUBLIC_SITE_URL` | `.env` | `frontend/web/.env` (optional public SEO canonical origin, defaults to `http://localhost:3000`) |
| `ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD`, `ADMIN_SEED_NAME` | `.env` | `backend/.env` only |
| `DEMO_MODE` | `.env` | `backend/.env` only; exposed to UI solely as `{ demoMode: boolean }` via `GET /api/v1/public/meta` |
| *(new)* `BACKEND_PORT`, `BACKEND_HOST` | — | `backend/.env` (`4000`, `127.0.0.1`) |
| *(new)* `API_INTERNAL_URL` | — | `frontend/web/.env` and `frontend/admin/.env` (`http://127.0.0.1:4000`) for SSR fetches |
| *(new)* `PORT`, `WEB_INTERNAL_PORT`, `ADMIN_INTERNAL_PORT`, `BACKEND_INTERNAL_PORT` | `scripts/gateway.mjs` | `gateway/` / root env (`3000`, `3002`, `3001`, `4000`) |
| *(new)* `UPLOAD_DIR` | — | `backend/.env` (`./uploads`) |

---

## 2. File-by-File Migration Map

| Current path | New path | Action | Notes |
|---|---|---|---|
| `package.json` | `package.json` | rewrite | Update scripts for `backend`, `frontend/web`, `frontend/admin`, `frontend/shared`, `gateway`, `pnpm api:gen`, lint/secret boundary checks |
| `pnpm-workspace.yaml` | `pnpm-workspace.yaml` | rewrite | Workspaces: `backend`, `frontend/*` (`web`, `admin`, `shared/*`), `gateway` (or root script) |
| `.gitignore` | `.gitignore` | rewrite | Ignore `backend/uploads/`, `backend/prisma/dev.db*`, `**/.env`, `.next/`, `dist/` |
| `.env` / `.env.example` | `backend/.env.example`, `frontend/web/.env.example`, `frontend/admin/.env.example`, `.env.example` | split | Secrets & DB URL live only in `backend/`; frontends only get `API_INTERNAL_URL` & `NEXT_PUBLIC_SITE_URL` |
| `next-env.d.ts`, `tsconfig.tsbuildinfo` | *(per-package `tsconfig.json`)* | delete | Root stray Next/TS build artifacts cleaned up |
| `compressed-2mb-SKYM_TECH_SOLUTIONS_Casters_Trolleys_Catalogue_Final-combined.pdf` | `reference/catalogue.pdf` | move | Keep original PDF under `reference/` |
| `WhatsApp Image 2026-12-09 at 9.14.*.jpeg` | `reference/whatsapp-images/*` | move | Keep reference images tidy outside repo root |
| `data/catalogue.json` | `backend/data/catalogue.json` | move | Source of truth catalogue JSON in `backend/data/` |
| `packages/db/prisma/schema.prisma` | `backend/prisma/schema.prisma` | move | Update `output` if needed; only in `backend/` |
| `packages/db/prisma/migrations/*` | `backend/prisma/migrations/*` | move | Preserve SQLite migration history |
| `packages/db/prisma/dev.db` | `backend/prisma/dev.db` | move | Git-ignored local SQLite DB |
| `packages/db/prisma/seed.ts` | `backend/prisma/seed.ts` | move & update | Point to `backend/data/catalogue.json` and `backend/src/lib/` |
| `packages/db/prisma/seed-demo.ts` | `backend/prisma/seed-demo.ts` | move & update | Update imports to `backend/src/` |
| `packages/db/prisma/clear-demo.ts` | `backend/prisma/clear-demo.ts` | move & update | Update imports to `backend/src/` |
| `packages/db/src/client.ts` | `backend/src/lib/prisma.ts` | move & rewrite | Load `backend/.env`, resolve SQLite `DATABASE_URL` |
| `packages/db/src/audit.ts` | `backend/src/modules/audit/audit.service.ts` | move & rewrite | Audit log writer + query service |
| `packages/db/src/index.ts`, `packages/db/package.json`, `packages/db/tsconfig.json` | — | delete | Replaced by `backend/` |
| `packages/catalogue/src/catalogue-schema.ts` | `backend/src/modules/catalogue/catalogue.schema.ts` | move | Zod schemas for catalogue validation |
| `packages/catalogue/src/admin-schemas.ts` | `backend/src/modules/catalogue/admin.schema.ts` & `backend/src/modules/quotations/quotation.schema.ts` | split | Move Zod schemas into backend modules; response/request types flow to `frontend/shared/api-client` via OpenAPI |
| `packages/catalogue/src/queries.ts` | `backend/src/modules/catalogue/catalogue.repo.ts` & `backend/src/modules/settings/settings.repo.ts` | split & rewrite | Repository layer backing Fastify `/api/v1/public/*` and `/api/v1/admin/*` routes |
| `packages/catalogue/src/constants.ts` | `backend/src/config/constants.ts`, `frontend/web/src/lib/formatters.ts`, `frontend/admin/src/lib/formatters.ts`, `frontend/shared/types/index.ts` | split | Business math (`calculateQuotationTotals`) moves to backend; UI labels/display formatters (`formatInr`, `VARIANT_TYPE_LABELS`, `COMPANY_DEFAULTS`, `CUSTOM_ENQUIRY_FIELDS`) live independently in each frontend/types |
| `packages/catalogue/src/demo.ts` | `backend/src/config/env.ts` & static UI constants in login components | split | `DEMO_MODE` check + production boot guard stay in `backend/`; static demo helper text stays in login UIs gated by `/api/v1/public/meta` |
| `packages/catalogue/src/rate-limit.ts` | `backend/src/plugins/rate-limit.ts` | move & rewrite | Fastify `@fastify/rate-limit` + per-account login lockout in `auth` module |
| `packages/catalogue/package.json`, `packages/catalogue/tsconfig.json`, `packages/catalogue/src/index.ts` | — | delete | Replaced by backend modules + `frontend/shared/types` |
| `packages/pdf/src/quotation-pdf.tsx` | `backend/src/pdf/quotation-pdf.tsx` | move | Rendered only in backend `/api/v1/customer/quotations/:id/pdf` and `/api/v1/admin/quotations/:id/pdf` |
| `packages/pdf/src/spec-pdf.tsx` | `backend/src/pdf/spec-pdf.tsx` | move | Rendered only in backend `/api/v1/public/products/:slug/spec-pdf` |
| `packages/pdf/src/index.ts`, `packages/pdf/package.json`, `packages/pdf/tsconfig.json` | — | delete | Replaced by `backend/src/pdf/*` |
| *(new)* `backend/src/server.ts`, `app.ts`, `config/env.ts` | `backend/src/*` | rewrite (new) | Fastify server on `127.0.0.1:4000`, Swagger/OpenAPI + Zod type provider, CORS, Helmet, cookies, CSRF |
| *(new)* `backend/src/modules/*` | `backend/src/modules/{auth,catalogue,enquiries,quotations,customers,dataReview,settings,audit,uploads}/*` | rewrite (new) | REST endpoints under `/api/v1/public/*`, `/api/v1/customer/*`, `/api/v1/admin/*` |
| *(new)* `backend/openapi.json` | `backend/openapi.json` | rewrite (new) | Generated from Fastify Zod schemas; drives `frontend/shared/api-client` |
| *(new)* `frontend/shared/api-client/*` | `frontend/shared/api-client/*` | rewrite (new) | `openapi-typescript` generated types + thin fetch wrapper (`createApiClient`) |
| *(new)* `frontend/shared/types/*` | `frontend/shared/types/*` | rewrite (new) | Pure TypeScript types/DTOs (no runtime backend code) |
| `apps/web/*` (pages, components, styles, fonts, brand assets) | `frontend/web/*` | move | Preserve routes, Tailwind tokens, fonts, brand assets, visual design |
| `apps/web/public/products/*` | `backend/uploads/catalogue/*` (or `/files/catalogue/*`) &/or `frontend/web/public/products/*` | move / serve via `/files/*` | Keep seeded `/products/*` working seamlessly (serve catalogue images via `/files/products/*` or keep static catalogue webp assets in `frontend/web/public/products/*` while admin-uploaded images go to `backend/uploads/products/*` served at `/files/products/*`) |
| `apps/web/src/app/api/*` & `apps/web/src/lib/auth.ts` | — (endpoints moved to `backend/src/modules/*`) | rewrite & delete | Delete Next.js DB/auth/PDF route handlers; pages & client components call `frontend/shared/api-client` |
| `apps/web/src/middleware.ts` | `frontend/web/src/middleware.ts` | rewrite | Validate customer session via `API_INTERNAL_URL/api/v1/customer/auth/me` (or cookie + backend verify) |
| `apps/web/next.config.ts`, `apps/web/package.json` | `frontend/web/next.config.ts`, `frontend/web/package.json` | rewrite | Remove `@skym/db`, `prisma`, `bcryptjs`, `@react-pdf/renderer`, `next-auth`, `DEMO_MODE` checks; add ESLint `no-restricted-imports` |
| `apps/admin/*` (pages, components, styles, fonts, brand assets) | `frontend/admin/*` | move | Preserve `basePath: "/admin"`, console design tokens, dark/light theme |
| `apps/admin/public/products/*` | — | delete | Duplicate copy no longer needed; admin previews images via `/files/...` or `/products/...` on same origin |
| `apps/admin/src/app/api/*` & `apps/admin/src/lib/auth.ts` | — (endpoints moved to `backend/src/modules/*`) | rewrite & delete | Delete Next.js DB/auth/PDF/upload route handlers; UI calls `/api/v1/admin/*` via `api-client` |
| `apps/admin/src/middleware.ts` | `frontend/admin/src/middleware.ts` | rewrite | Verify admin session via `GET ${API_INTERNAL_URL}/api/v1/admin/auth/me` forwarding `cookie` header; enforce `X-Robots-Tag: noindex, nofollow` |
| `apps/admin/next.config.ts`, `apps/admin/package.json` | `frontend/admin/next.config.ts`, `frontend/admin/package.json` | rewrite | Remove `@skym/db`, `prisma`, `bcryptjs`, `@react-pdf/renderer`, `next-auth`; add ESLint `no-restricted-imports` |
| `scripts/gateway.mjs`, `scripts/dev.mjs`, `scripts/start.mjs` | `gateway/src/server.mjs` (or `gateway/gateway.mjs`), `gateway/Caddyfile`, `gateway/nginx.conf`, `scripts/dev.mjs`, `scripts/start.mjs` | move & rewrite | Gateway on `:3000` routes `/api/*` → `:4000`, `/files/*` → `:4000`, `/admin*` → `:3001`, `/*` → `:3002` |
| `tests/unit/catalogue.test.ts` | `backend/tests/unit/catalogue.test.ts` + new API integration tests in `backend/tests/` | move & expand | Add Fastify API integration tests (temp SQLite DB, auth separation, lockout, math, SKU uniqueness, uploads) |
| `tests/e2e/skym.spec.ts`, `playwright.config.ts` | `tests/e2e/skym.spec.ts`, `playwright.config.ts` | update (URLs to single origin `:3000`) | Run unchanged E2E flows over `http://127.0.0.1:3000` (including `/admin` via single origin) |
| `docs/*`, `README.md`, `PRODUCT.md` | `docs/*`, `README.md`, `PRODUCT.md` | update | Add `docs/architecture.md`, `docs/api.md`, `docs/migration-map.md`; update `README.md` |

---

## 3. Target Ports & Single-Origin Routing (`gateway/`)

| Service | Bind Host | Port | Role |
|---|---|---|---|
| `gateway` | `0.0.0.0` / `localhost` | `3000` | Single public origin (`http://localhost:3000`) |
| `frontend/admin` | `127.0.0.1` | `3001` | Admin Next.js app (`basePath: "/admin"`) |
| `frontend/web` | `127.0.0.1` | `3002` | Public & customer Next.js app (`/`) |
| `backend` | `127.0.0.1` | `4000` | Fastify REST API (`/api/v1/*`, `/files/*`, `/api/docs` in dev) |

Routing rules on `:3000`:
- `/api/*` → `127.0.0.1:4000`
- `/files/*` → `127.0.0.1:4000`
- `/admin`, `/admin/*` (including `/admin/_next/*` and HMR WebSockets) → `127.0.0.1:3001`
- `/*` (including `/_next/*` and HMR WebSockets) → `127.0.0.1:3002`
