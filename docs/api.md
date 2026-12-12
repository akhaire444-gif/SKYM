# SKYM TECH SOLUTIONS — REST API Reference

Base prefix: `/api/v1` (proxied on the single origin `http://localhost:3000/api/v1/...`)  
Interactive Swagger UI (development only): `http://localhost:3000/api/docs`  
Generated OpenAPI 3.0.3 schema: [openapi.json](file:///c:/Users/Anuj%20Khaire/skym/backend/openapi.json)

---

## Conventions

- **Validation & Client Generation**: Every route defines Zod schemas via `fastify-type-provider-zod`. Run `pnpm api:gen` to regenerate `backend/openapi.json` and `frontend/shared/api-client/src/schema.d.ts`. CI checks parity with `pnpm api:check`.
- **Error Envelope**:
  ```json
  {
    "error": {
      "code": "ERROR_CODE",
      "message": "Human-readable description",
      "fieldErrors": { "field": ["Reason"] }
    }
  }
  ```
- **Pagination**: `?page=1&pageSize=50` → `{ items: [...], total, page, pageSize }`.
- **CSRF**: All `POST`, `PUT`, `PATCH`, `DELETE` requests under `/api/v1/*` require matching `skym_csrf` cookie and `x-csrf-token` header (obtained via `GET /api/v1/public/csrf` or `GET /api/v1/public/meta`).

---

## Endpoint Groups

### 1. Public (`/api/v1/public/*`) — No Auth
- `GET /api/v1/public/health` — liveness check
- `GET /api/v1/public/csrf` — issues/returns double-submit CSRF token
- `GET /api/v1/public/meta` — returns `{ demoMode, company, publishedProductCount, publishedVariantCount }` (never returns credentials)
- `GET /api/v1/public/categories` & `GET /api/v1/public/categories/:slug`
- `GET /api/v1/public/series`
- `GET /api/v1/public/filters` — wheel diameters, materials, mounting types
- `GET /api/v1/public/products` — server-side search, filters (`category`, `series`, `type`, `diameter`, `loadMin`, `loadMax`, `material`, `sort`), and pagination
- `GET /api/v1/public/products/:slug` — published product family + spec columns + variants + related products
- `GET /api/v1/public/products/:slug/spec-pdf` — specification sheet PDF
- `GET /api/v1/public/load-selector` — variants matching `?loadKg=&diameter=`
- `GET /api/v1/public/sitemap` — published category and product slugs
- `POST /api/v1/public/enquiries` — submit RFQ / Custom PU / Contact enquiry (JSON or `multipart/form-data` up to 3 files <= 10 MB)

### 2. Customer (`/api/v1/customer/*`) — Requires `skym_web_session`
- `POST /api/v1/customer/auth/register` — register customer account & link prior guest enquiries by email
- `POST /api/v1/customer/auth/login` & `POST /api/v1/customer/auth/logout` & `GET /api/v1/customer/auth/me`
- `GET / POST / PATCH / DELETE /api/v1/customer/quote-cart` — persistent RFQ cart
- `GET /api/v1/customer/enquiries` — customer's enquiries and `SENT` quotations with GST totals
- `GET /api/v1/customer/quotations/:id/pdf` — download own `SENT` quotation PDF

### 3. Admin (`/api/v1/admin/*`) — Requires `skym_admin_session` (`X-Robots-Tag: noindex, nofollow`)
- `POST /api/v1/admin/auth/login` (supports optional `totpCode`, 8h idle timeout) & `POST /api/v1/admin/auth/logout` & `GET /api/v1/admin/auth/me`
- `GET /api/v1/admin/dashboard` — KPI counts, recent enquiries, top categories
- `GET / POST /api/v1/admin/products`, `GET / PUT / DELETE /api/v1/admin/products/:id`, `GET /api/v1/admin/products/meta`, `POST /api/v1/admin/products/bulk`
- `GET /api/v1/admin/data-review`, `PATCH /api/v1/admin/data-review/:variantId`
- `GET / POST /api/v1/admin/categories`, `POST /api/v1/admin/series`
- `GET /api/v1/admin/enquiries`, `GET / PATCH /api/v1/admin/enquiries/:id`, `POST /api/v1/admin/enquiries/:id/convert`
- `GET / POST /api/v1/admin/quotations`, `GET /api/v1/admin/quotations/meta`, `GET / PUT / DELETE /api/v1/admin/quotations/:id`, `GET /api/v1/admin/quotations/:id/pdf`
- `GET /api/v1/admin/customers`
- `GET / PUT /api/v1/admin/settings`
- `GET /api/v1/admin/audit`
- `POST /api/v1/admin/uploads` — upload product images (`.webp,.png,.jpg,.jpeg,.svg`, <= 10 MB) → `/files/products/...`

### 4. Files (`/files/*`)
- `GET /files/products/:filename` — public uploaded product images (`X-Content-Type-Options: nosniff`)
- `GET /files/enquiries/:filename` — private enquiry attachments (requires signed `?expires=&token=` or `skym_admin_session`)
