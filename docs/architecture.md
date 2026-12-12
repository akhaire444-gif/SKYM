# SKYM TECH SOLUTIONS — System Architecture

## 1. Topology & Single-Origin Routing

```
  Browser (http://localhost:3000)
          │
          ▼
  ┌─────────────────────────────────────────┐
  │        gateway/ (:3000 public)          │
  │  Node http-proxy / Caddy / Nginx        │
  └───┬─────────────┬──────────────┬────────┘
      │ /*          │ /admin/*     │ /api/* , /files/*
      ▼             ▼              ▼
  ┌────────┐   ┌──────────┐   ┌───────────────────────┐
  │ web    │   │ admin    │   │ backend               │
  │ :3002  │   │ :3001    │   │ :4000 (127.0.0.1)     │
  │ Next15 │   │ Next15   │   │ Fastify + Zod         │
  │ (UI)   │   │ basePath │   │ Prisma + React-PDF    │
  └────┬───┘   └────┬─────┘   └──────────┬────────────┘
       │ SSR fetch  │ SSR fetch          │
       │ (API_INTERNAL_URL)              ▼
       └────────────┴────────►  SQLite (dev) / PostgreSQL (prod)
                                + backend/uploads/ (disk / S3)
```

- **Only `gateway/` binds publicly** (default `:3000`).
- `backend` (`127.0.0.1:4000`), `frontend/admin` (`127.0.0.1:3001`), and `frontend/web` (`127.0.0.1:3002`) listen strictly on loopback (`127.0.0.1`).
- Next.js Server Components call `API_INTERNAL_URL` (`http://127.0.0.1:4000`) forwarding the incoming `cookie` header. Browser components call relative `/api/v1/...` routes on the same origin (`:3000`).

---

## 2. Strict Boundary Rules

1. **No cross-imports**:
   - `frontend/*` never imports from `backend/*`, `@prisma/client`, `prisma`, `bcryptjs`, or `next-auth`.
   - `backend/` never imports from `frontend/*`.
   - `frontend/web` and `frontend/admin` do not share UI components, Tailwind tokens, or fonts.
   - The sole contract between `backend/` and `frontend/` is `backend/openapi.json` → `frontend/shared/api-client`.
   - Enforced by ESLint `no-restricted-imports` and `pnpm check:boundaries` + `pnpm check:bundles`.
2. **Auth & Cookie Isolation**:
   - Customers use `skym_web_session` signed with `CUSTOMER_SESSION_SECRET`, accepted only on `/api/v1/customer/*` (and optional linking on `POST /api/v1/public/enquiries`).
   - Admins use `skym_admin_session` signed with `ADMIN_SESSION_SECRET` with an **8-hour idle timeout**, accepted only on `/api/v1/admin/*`.
   - Both login endpoints enforce rate limiting and **5-failure / 15-minute** account lockouts and return generic `"Invalid email or password."` for cross-role attempts.
3. **CSRF & Security Hardening**:
   - Double-submit CSRF cookie (`skym_csrf`) + `x-csrf-token` header required on all mutating `/api/v1/*` requests.
   - `X-Robots-Tag: noindex, nofollow` applied on all `/admin/*` and `/api/v1/admin/*` responses.
   - Private enquiry attachments (`backend/uploads/enquiries/*`) require either a valid `skym_admin_session` or a short-lived HMAC-signed URL (`/files/enquiries/:file?expires=...&token=...`).
   - Backend refuses to boot if `NODE_ENV=production` and `DEMO_MODE=true`.
