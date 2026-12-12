import { execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "skym-backend-test-"));
const tempDbPath = path.join(tempDir, "test.db");
const tempUploadsDir = path.join(tempDir, "uploads");

process.env.SKIP_DOTENV = "true";
process.env.NODE_ENV = "test";
process.env.DATABASE_URL = `file:${tempDbPath.replace(/\\/g, "/")}`;
process.env.UPLOAD_DIR = tempUploadsDir;
process.env.CUSTOMER_SESSION_SECRET = "test-customer-secret-32-chars-minimum-123";
process.env.ADMIN_SESSION_SECRET = "test-admin-secret-32-chars-minimum-456";
process.env.SIGNED_FILE_SECRET = "test-signed-file-secret-32-chars-789";
process.env.DEMO_MODE = "true";

let app: FastifyInstance;
let prisma: typeof import("../src/lib/prisma.js").prisma;
let categoryId = "";
let seriesId = "";
let productId = "";
let variantId = "";

function extractCookie(setCookieHeaders: string | string[] | undefined, name: string): string | null {
  if (!setCookieHeaders) return null;
  const list = Array.isArray(setCookieHeaders) ? setCookieHeaders : [setCookieHeaders];
  for (const raw of list) {
    const [pair] = raw.split(";");
    const eq = pair.indexOf("=");
    if (eq > 0 && pair.slice(0, eq).trim() === name) {
      return pair.slice(eq + 1).trim();
    }
  }
  return null;
}

async function getCsrfPair() {
  const res = await app.inject({ method: "GET", url: "/api/v1/public/csrf" });
  const cookieVal = extractCookie(res.headers["set-cookie"], "skym_csrf")!;
  return {
    csrfCookie: `skym_csrf=${cookieVal}`,
    csrfHeader: cookieVal,
  };
}

describe("Backend API Integration (SQLite temp DB)", () => {
  beforeAll(async () => {
    const prismaBin = path.resolve(
      process.cwd(),
      "node_modules",
      ".bin",
      process.platform === "win32" ? "prisma.cmd" : "prisma"
    );
    execSync(`"${prismaBin}" db push --skip-generate --schema=prisma/schema.prisma`, {
      cwd: process.cwd(),
      env: { ...process.env },
      stdio: "pipe",
    });

    const prismaMod = await import("../src/lib/prisma.js");
    prisma = prismaMod.prisma;
    const { hashPassword } = await import("../src/lib/hashing.js");
    const { buildApp } = await import("../src/app.js");

    await prisma.companySettings.create({
      data: {
        singletonKey: "default",
        companyName: "SKYM TECH SOLUTIONS",
        defaultGstRate: 18,
      },
    });

    const cat = await prisma.category.create({
      data: { slug: "heavy-duty-casters", name: "Heavy Duty Casters", order: 1 },
    });
    categoryId = cat.id;

    const ser = await prisma.series.create({
      data: { code: "FY", name: "FY Series" },
    });
    seriesId = ser.id;

    const prod = await prisma.product.create({
      data: {
        slug: "fy-test-caster",
        name: "FY Test Heavy Caster",
        categoryId,
        seriesId,
        seriesTags: ["FY"],
        section: "CASTERS_WHEELS_TROLLEYS",
        description: "Test caster family",
        features: ["High load"],
        applications: ["Factory"],
        warrantyBadge: true,
        sourcePage: 10,
        status: "PUBLISHED",
        images: { create: [{ url: "/products/test.webp", alt: "Test", order: 1 }] },
        specColumns: { create: [{ key: "loadKg", label: "Load", unit: "kg", order: 1 }] },
        variants: {
          create: [
            {
              uniqueKey: "FY::fy-test-caster::FY-100::SWIVEL",
              sku: "FY-100",
              printedCode: "FY-100",
              codeIsGenerated: false,
              type: "SWIVEL",
              wheelMaterial: "PU",
              wheelDiameterMm: 100,
              loadKg: 250,
              specs: { loadKg: 250 },
              rawSpecs: { loadKg: 250 },
              needsVerification: true,
              verificationNote: "Confirm load rating",
            },
          ],
        },
      },
      include: { variants: true },
    });
    productId = prod.id;
    variantId = prod.variants[0].id;

    await prisma.user.createMany({
      data: [
        {
          name: "Test Customer",
          email: "customer@test.local",
          passwordHash: await hashPassword("CustomerPass123!"),
          role: "CUSTOMER",
        },
        {
          name: "Other Customer",
          email: "other@test.local",
          passwordHash: await hashPassword("OtherPass123!"),
          role: "CUSTOMER",
        },
        {
          name: "Test Admin",
          email: "admin@test.local",
          passwordHash: await hashPassword("AdminPass123!"),
          role: "ADMIN",
        },
        {
          name: "Locked Customer",
          email: "lockcust@test.local",
          passwordHash: await hashPassword("CorrectPass123!"),
          role: "CUSTOMER",
        },
      ],
    });

    app = await buildApp();
    await app.ready();
  });

  afterAll(async () => {
    await app?.close();
    await prisma?.$disconnect();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it("returns public meta without leaking credentials and serves public products + spec PDF", async () => {
    const metaRes = await app.inject({ method: "GET", url: "/api/v1/public/meta" });
    expect(metaRes.statusCode).toBe(200);
    const metaBody = metaRes.json();
    expect(metaBody.demoMode).toBe(true);
    expect(JSON.stringify(metaBody)).not.toContain("Admin@Demo123");
    expect(JSON.stringify(metaBody)).not.toContain("Customer@Demo123");

    const prodRes = await app.inject({
      method: "GET",
      url: "/api/v1/public/products?q=FY-100",
    });
    expect(prodRes.statusCode).toBe(200);
    expect(prodRes.json().total).toBe(1);

    const pdfRes = await app.inject({
      method: "GET",
      url: "/api/v1/public/products/fy-test-caster/spec-pdf",
    });
    expect(pdfRes.statusCode).toBe(200);
    expect(pdfRes.headers["content-type"]).toContain("application/pdf");
    expect(pdfRes.rawPayload.subarray(0, 4).toString()).toBe("%PDF");
  });

  it("enforces double-submit CSRF on mutating endpoints", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/customer/auth/login",
      payload: { email: "customer@test.local", password: "CustomerPass123!" },
    });
    expect(res.statusCode).toBe(403);
    expect(res.json().error.code).toBe("CSRF_INVALID");
  });

  it("enforces strict Customer/Admin auth separation and cross-role rejection", async () => {
    const { csrfCookie, csrfHeader } = await getCsrfPair();

    // Cross-role: customer creds on admin login -> generic invalid credentials
    const cross1 = await app.inject({
      method: "POST",
      url: "/api/v1/admin/auth/login",
      headers: { cookie: csrfCookie, "x-csrf-token": csrfHeader },
      payload: { email: "customer@test.local", password: "CustomerPass123!" },
    });
    expect(cross1.statusCode).toBe(401);
    expect(cross1.json().error.message).toBe("Invalid email or password.");

    // Cross-role: admin creds on customer login -> generic invalid credentials
    const cross2 = await app.inject({
      method: "POST",
      url: "/api/v1/customer/auth/login",
      headers: { cookie: csrfCookie, "x-csrf-token": csrfHeader },
      payload: { email: "admin@test.local", password: "AdminPass123!" },
    });
    expect(cross2.statusCode).toBe(401);
    expect(cross2.json().error.message).toBe("Invalid email or password.");

    // Real customer login
    const custLogin = await app.inject({
      method: "POST",
      url: "/api/v1/customer/auth/login",
      headers: { cookie: csrfCookie, "x-csrf-token": csrfHeader },
      payload: { email: "customer@test.local", password: "CustomerPass123!" },
    });
    expect(custLogin.statusCode).toBe(200);
    const custSession = extractCookie(custLogin.headers["set-cookie"], "skym_web_session");
    expect(custSession).toBeTruthy();

    // Customer cookie works on customer route, rejected on admin route
    const custMe = await app.inject({
      method: "GET",
      url: "/api/v1/customer/auth/me",
      headers: { cookie: `skym_web_session=${custSession}` },
    });
    expect(custMe.statusCode).toBe(200);

    const custOnAdmin = await app.inject({
      method: "GET",
      url: "/api/v1/admin/products",
      headers: { cookie: `skym_web_session=${custSession}` },
    });
    expect(custOnAdmin.statusCode).toBe(401);
    expect(custOnAdmin.headers["x-robots-tag"]).toContain("noindex");

    // Real admin login
    const adminLogin = await app.inject({
      method: "POST",
      url: "/api/v1/admin/auth/login",
      headers: { cookie: csrfCookie, "x-csrf-token": csrfHeader },
      payload: { email: "admin@test.local", password: "AdminPass123!" },
    });
    expect(adminLogin.statusCode).toBe(200);
    const adminSession = extractCookie(adminLogin.headers["set-cookie"], "skym_admin_session");
    expect(adminSession).toBeTruthy();

    // Admin cookie rejected on customer route
    const adminOnCust = await app.inject({
      method: "GET",
      url: "/api/v1/customer/auth/me",
      headers: { cookie: `skym_admin_session=${adminSession}` },
    });
    expect(adminOnCust.statusCode).toBe(401);
  });

  it("locks account after 5 failed login attempts", async () => {
    const { csrfCookie, csrfHeader } = await getCsrfPair();

    for (let i = 0; i < 5; i++) {
      const fail = await app.inject({
        method: "POST",
        url: "/api/v1/customer/auth/login",
        headers: { cookie: csrfCookie, "x-csrf-token": csrfHeader },
        payload: { email: "lockcust@test.local", password: "WrongPassword!" },
      });
      expect(fail.statusCode).toBe(401);
    }

    // 6th attempt even with CORRECT password is locked out
    const blocked = await app.inject({
      method: "POST",
      url: "/api/v1/customer/auth/login",
      headers: { cookie: csrfCookie, "x-csrf-token": csrfHeader },
      payload: { email: "lockcust@test.local", password: "CorrectPass123!" },
    });
    expect(blocked.statusCode).toBe(401);
  });

  it("handles enquiry -> quotation math + PDF -> customer isolation + signed attachment URLs", async () => {
    const { csrfCookie, csrfHeader } = await getCsrfPair();

    // Login customer & admin
    const custLogin = await app.inject({
      method: "POST",
      url: "/api/v1/customer/auth/login",
      headers: { cookie: csrfCookie, "x-csrf-token": csrfHeader },
      payload: { email: "customer@test.local", password: "CustomerPass123!" },
    });
    const custSession = extractCookie(custLogin.headers["set-cookie"], "skym_web_session")!;

    const otherLogin = await app.inject({
      method: "POST",
      url: "/api/v1/customer/auth/login",
      headers: { cookie: csrfCookie, "x-csrf-token": csrfHeader },
      payload: { email: "other@test.local", password: "OtherPass123!" },
    });
    const otherSession = extractCookie(otherLogin.headers["set-cookie"], "skym_web_session")!;

    const adminLogin = await app.inject({
      method: "POST",
      url: "/api/v1/admin/auth/login",
      headers: { cookie: csrfCookie, "x-csrf-token": csrfHeader },
      payload: { email: "admin@test.local", password: "AdminPass123!" },
    });
    const adminSession = extractCookie(adminLogin.headers["set-cookie"], "skym_admin_session")!;

    // Submit enquiry with multipart attachment
    const boundary = "----SkymTestBoundary";
    const payloadJson = JSON.stringify({
      type: "QUOTE",
      contactName: "Test Customer",
      phone: "9822000000",
      email: "customer@test.local",
      items: [{ productId, variantId, qty: 4 }],
    });
    const bodyParts = [
      `--${boundary}\r\nContent-Disposition: form-data; name="payload"\r\n\r\n${payloadJson}\r\n`,
      `--${boundary}\r\nContent-Disposition: form-data; name="files"; filename="drawing.pdf"\r\nContent-Type: application/pdf\r\n\r\n%PDF-1.4\n%%EOF\r\n`,
      `--${boundary}--\r\n`,
    ].join("");

    const enqRes = await app.inject({
      method: "POST",
      url: "/api/v1/public/enquiries",
      headers: {
        cookie: `${csrfCookie}; skym_web_session=${custSession}`,
        "x-csrf-token": csrfHeader,
        "content-type": `multipart/form-data; boundary=${boundary}`,
      },
      payload: bodyParts,
    });
    expect(enqRes.statusCode).toBe(201);
    const enqId = enqRes.json().id;

    // Admin reads enquiry and gets signed file URL
    const adminEnq = await app.inject({
      method: "GET",
      url: `/api/v1/admin/enquiries/${enqId}`,
      headers: { cookie: `skym_admin_session=${adminSession}` },
    });
    expect(adminEnq.statusCode).toBe(200);
    const signedUrl: string = adminEnq.json().enquiry.files[0].url;
    expect(signedUrl).toContain("/files/enquiries/");
    expect(signedUrl).toContain("token=");

    // Unsigned direct request to private file fails
    const unsignedFile = await app.inject({
      method: "GET",
      url: signedUrl.split("?")[0],
    });
    expect(unsignedFile.statusCode).toBe(403);

    // Signed URL succeeds
    const signedFile = await app.inject({ method: "GET", url: signedUrl });
    expect(signedFile.statusCode).toBe(200);

    // Convert enquiry to draft quotation
    const convRes = await app.inject({
      method: "POST",
      url: `/api/v1/admin/enquiries/${enqId}/convert`,
      headers: {
        cookie: `${csrfCookie}; skym_admin_session=${adminSession}`,
        "x-csrf-token": csrfHeader,
      },
    });
    expect(convRes.statusCode).toBe(201);
    const quotationId = convRes.json().quotationId;

    // Update quotation pricing and mark SENT -> verify GST math
    const updRes = await app.inject({
      method: "PUT",
      url: `/api/v1/admin/quotations/${quotationId}`,
      headers: {
        cookie: `${csrfCookie}; skym_admin_session=${adminSession}`,
        "x-csrf-token": csrfHeader,
      },
      payload: {
        customerName: "Test Customer",
        customerEmail: "customer@test.local",
        status: "SENT",
        gstRate: 18,
        lines: [{ variantId, sku: "FY-100", description: "FY Caster", qty: 4, unitPrice: 1000 }],
      },
    });
    expect(updRes.statusCode).toBe(200);
    expect(updRes.json().totals).toMatchObject({
      subtotal: 4000,
      cgst: 360,
      sgst: 360,
      totalGst: 720,
      grandTotal: 4720,
    });

    // Owner customer can download PDF; other customer gets 403
    const custPdf = await app.inject({
      method: "GET",
      url: `/api/v1/customer/quotations/${quotationId}/pdf`,
      headers: { cookie: `skym_web_session=${custSession}` },
    });
    expect(custPdf.statusCode).toBe(200);
    expect(custPdf.rawPayload.subarray(0, 4).toString()).toBe("%PDF");

    const otherPdf = await app.inject({
      method: "GET",
      url: `/api/v1/customer/quotations/${quotationId}/pdf`,
      headers: { cookie: `skym_web_session=${otherSession}` },
    });
    expect(otherPdf.statusCode).toBe(403);
  });

  it("enforces SKU uniqueness, data-review verification, and upload validation", async () => {
    const { csrfCookie, csrfHeader } = await getCsrfPair();
    const adminLogin = await app.inject({
      method: "POST",
      url: "/api/v1/admin/auth/login",
      headers: { cookie: csrfCookie, "x-csrf-token": csrfHeader },
      payload: { email: "admin@test.local", password: "AdminPass123!" },
    });
    const adminSession = extractCookie(adminLogin.headers["set-cookie"], "skym_admin_session")!;

    // Duplicate SKU within same series + family + type -> 409
    const dupRes = await app.inject({
      method: "POST",
      url: "/api/v1/admin/products",
      headers: {
        cookie: `${csrfCookie}; skym_admin_session=${adminSession}`,
        "x-csrf-token": csrfHeader,
      },
      payload: {
        name: "Dup Test",
        slug: "dup-test-family",
        categoryId,
        seriesId,
        description: "Desc",
        sourcePage: 12,
        specColumns: [{ key: "loadKg", label: "Load", unit: "kg", order: 1 }],
        variants: [
          { sku: "DUP-1", type: "SWIVEL", wheelMaterial: "PU" },
          { sku: "DUP-1", type: "SWIVEL", wheelMaterial: "PU" },
        ],
      },
    });
    expect(dupRes.statusCode).toBe(409);
    expect(dupRes.json().error.code).toBe("DUPLICATE_SKU");

    // Data review confirm updates variant and clears flag
    const drRes = await app.inject({
      method: "PATCH",
      url: `/api/v1/admin/data-review/${variantId}`,
      headers: {
        cookie: `${csrfCookie}; skym_admin_session=${adminSession}`,
        "x-csrf-token": csrfHeader,
      },
      payload: {
        needsVerification: false,
        specs: { loadKg: 275 },
      },
    });
    expect(drRes.statusCode).toBe(200);
    expect(drRes.json().variant.needsVerification).toBe(false);

    const pubCheck = await app.inject({
      method: "GET",
      url: "/api/v1/public/products/fy-test-caster",
    });
    expect(pubCheck.json().product.variants[0].specs.loadKg).toBe(275);

    // Upload validation: invalid extension rejected, valid PNG accepted & served
    const boundary = "----UploadBoundary";
    const badBody = [
      `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="evil.exe"\r\nContent-Type: application/octet-stream\r\n\r\nMZ\r\n`,
      `--${boundary}--\r\n`,
    ].join("");
    const badUpload = await app.inject({
      method: "POST",
      url: "/api/v1/admin/uploads",
      headers: {
        cookie: `${csrfCookie}; skym_admin_session=${adminSession}`,
        "x-csrf-token": csrfHeader,
        "content-type": `multipart/form-data; boundary=${boundary}`,
      },
      payload: badBody,
    });
    expect(badUpload.statusCode).toBe(400);
    expect(badUpload.json().error.code).toBe("INVALID_FILE_TYPE");

    const goodBody = [
      `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="caster.png"\r\nContent-Type: image/png\r\n\r\nPNGDATA\r\n`,
      `--${boundary}--\r\n`,
    ].join("");
    const goodUpload = await app.inject({
      method: "POST",
      url: "/api/v1/admin/uploads",
      headers: {
        cookie: `${csrfCookie}; skym_admin_session=${adminSession}`,
        "x-csrf-token": csrfHeader,
        "content-type": `multipart/form-data; boundary=${boundary}`,
      },
      payload: goodBody,
    });
    expect(goodUpload.statusCode).toBe(201);
    const imgUrl: string = goodUpload.json().url;
    expect(imgUrl).toMatch(/^\/files\/products\//);

    const imgGet = await app.inject({ method: "GET", url: imgUrl });
    expect(imgGet.statusCode).toBe(200);
    expect(imgGet.headers["x-content-type-options"]).toBe("nosniff");
  });
});
