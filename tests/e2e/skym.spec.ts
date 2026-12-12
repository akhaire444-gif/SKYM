import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import path from "node:path";
import fs from "node:fs";

const SCREENSHOT_DIR = path.resolve(process.cwd(), "test-results/screenshots");

test.beforeAll(() => {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
});

test.describe("Public Site, Accessibility & Responsive Checks", () => {
  const viewports = [
    { name: "360", width: 360, height: 800 },
    { name: "768", width: 768, height: 1024 },
    { name: "1280", width: 1280, height: 800 },
  ];

  for (const vp of viewports) {
    test(`renders key pages cleanly without overflow at ${vp.width}px`, async ({ page }) => {
      const consoleErrors: string[] = [];
      page.on("console", (msg) => {
        if (msg.type() === "error") consoleErrors.push(msg.text());
      });
      page.on("pageerror", (err) => consoleErrors.push(err.message));

      await page.setViewportSize({ width: vp.width, height: vp.height });

      await page.goto("/");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const homeOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(homeOverflow).toBe(false);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, `home_${vp.name}.png`), fullPage: false });

      await page.goto("/products");
      await expect(page.getByText(/Showing 49 families/)).toBeVisible();
      const listOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(listOverflow).toBe(false);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, `products_${vp.name}.png`), fullPage: false });

      await page.goto("/products/ly-cast-iron-pu-ehd-caster");
      await expect(page.getByText("Warranty and test certificate given").first()).toBeVisible();
      const detailOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(detailOverflow).toBe(false);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, `detail_${vp.name}.png`), fullPage: false });

      expect(consoleErrors).toEqual([]);
    });
  }

  test("passes axe accessibility checks on core routes", async ({ page }) => {
    for (const route of ["/", "/products", "/products/ly-cast-iron-pu-ehd-caster", "/load-selector", "/quote", "/login"]) {
      await page.goto(route);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      const serious = results.violations.filter(
        (v) => v.impact === "serious" || v.impact === "critical"
      );
      expect(serious, `Axe serious/critical violations on ${route}: ${JSON.stringify(serious)}`).toEqual([]);
    }
  });
});

test.describe("B2B Workflows & Security", () => {
  test("blocks /admin on web (404) and enforces auth + noindex on separate admin app", async ({
    page,
    request,
  }) => {
    const webAdminRes = await request.get("http://127.0.0.1:3000/admin");
    expect(webAdminRes.status()).toBe(404);

    await page.goto("http://127.0.0.1:3001/");
    await expect(page).toHaveURL(/127\.0\.0\.1:3001\/login/);

    const apiRes = await request.get("http://127.0.0.1:3001/api/admin/products");
    expect(apiRes.status()).toBe(401);
    expect(apiRes.headers()["x-robots-tag"]).toContain("noindex");
  });

  test("filters by load, adds variant to quote, and submits guest enquiry", async ({ page }) => {
    await page.goto("/load-selector?loadKg=1000");
    await expect(page.getByText("LY-1311").first()).toBeVisible();

    await page.goto("/products/ly-cast-iron-pu-ehd-caster");
    await page.getByRole("button", { name: "Add to Quote" }).click();
    await expect(page.getByRole("button", { name: "Added to Quote List" })).toBeVisible();

    await page.goto("/quote");
    await expect(page.getByText("LY Cast Iron PU, Double Ball Bearings Extra Heavy Duty Caster")).toBeVisible();

    await page.getByLabel("Full Name *").fill("Test Maintenance Engineer");
    await page.getByLabel("Company Name").fill("Bhosari Engineering Works");
    await page.getByLabel("Phone / Mobile *").fill("9822000001");
    await page.getByLabel("City / Location").fill("Pune");
    await page.getByRole("button", { name: "Submit Request for Quote" }).click();

    await expect(page.getByText(/Enquiry Submitted \(ENQ-/)).toBeVisible();
  });

  test("customer registers, submits enquiry, tracks status, and admin creates product + quotation PDF", async ({ page }) => {
    const uniqueEmail = `buyer-${Date.now()}@example.test`;
    await page.goto("/register");
    await page.getByLabel("Full Name *").fill("QA Buyer");
    await page.getByLabel("Email Address *").fill(uniqueEmail);
    await page.getByLabel("Phone / Mobile").fill("9822000002");
    await page.getByLabel("Company Name").fill("Pune Industrial Co");
    await page.getByLabel("City").fill("Pune");
    await page.getByLabel("Password * (min 8 characters)").fill("BuyerPass!2026");
    await page.getByRole("button", { name: "Register" }).click();

    await expect(page).toHaveURL(/\/my-enquiries/);

    // Add item to quote and submit as logged-in customer
    await page.goto("/products/fy-anti-skid-pu-pvc-caster");
    await page.getByRole("button", { name: "Add to Quote" }).click();
    await page.goto("/quote");
    await page.getByLabel("Phone / Mobile *").fill("9822000002");
    await page.getByRole("button", { name: "Submit Request for Quote" }).click();
    const confirmText = await page.getByText(/Enquiry Submitted \(ENQ-/).textContent();
    const match = confirmText?.match(/ENQ-[A-Z0-9-]+/);
    const enqRef = match?.[0] ?? "";
    expect(enqRef).toMatch(/^ENQ-/);

    await page.goto("/my-enquiries");
    await expect(page.getByText(enqRef)).toBeVisible();

    // Customer cannot sign in to admin app (port 3001)
    await page.goto("http://127.0.0.1:3001/login");
    await page.getByLabel("Admin Email").fill(uniqueEmail);
    await page.getByLabel("Password").fill("BuyerPass!2026");
    await page.getByRole("button", { name: "Sign In to Console" }).click();
    await expect(page.getByRole("alert")).toBeVisible();

    // Sign in as Admin on separate admin app (port 3001)
    await page.getByLabel("Admin Email").fill(process.env.ADMIN_SEED_EMAIL || "admin@skym.local");
    await page.getByLabel("Password").fill(process.env.ADMIN_SEED_PASSWORD || "SkymAdmin!2026Dev");
    await page.getByRole("button", { name: "Sign In to Console" }).click();

    await expect(page).toHaveURL("http://127.0.0.1:3001/");
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "admin_dashboard_1280.png") });

    // Admin creates a new product family (DRAFT so public counts stay 49)
    await page.goto("http://127.0.0.1:3001/products/new");
    const testSlug = `qa-test-caster-${Date.now()}`;
    await page.getByLabel("Publication status").selectOption("DRAFT");
    await page.locator("input").nth(0).fill("QA Verification Caster");
    await page.locator("input").nth(1).fill(testSlug);
    await page.locator("textarea").first().fill("Temporary QA verification caster entry.");
    await page.getByPlaceholder("Internal SKU").or(page.locator("table input").first()).fill("QA-001");
    await page.getByRole("button", { name: "Save Changes" }).click();
    await expect(page).toHaveURL(/127\.0\.0\.1:3001\/products\/[a-z0-9]+/i);

    // Admin opens customer enquiry and converts to quotation
    await page.goto("http://127.0.0.1:3001/enquiries");
    await page.getByRole("row", { name: new RegExp(enqRef) }).getByRole("link", { name: "Open" }).click();
    await page.getByRole("button", { name: "Convert to Quotation" }).click();
    await expect(page).toHaveURL(/127\.0\.0\.1:3001\/quotations\/[a-z0-9]+/i);

    // Set unit price and mark SENT
    const priceInput = page.getByLabel("Unit price").first();
    await priceInput.fill("1250");
    await page.getByRole("button", { name: "Mark Sent" }).click();
    await expect(page.getByText("Quotation saved (SENT).")).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "admin_quotation_1280.png") });

    // Download Quotation PDF and verify PDF bytes
    const pdfHref = await page.getByRole("link", { name: "Download PDF" }).getAttribute("href");
    expect(pdfHref).toBeTruthy();
    const pdfResp = await page.request.get(`http://127.0.0.1:3001${pdfHref!}`);
    expect(pdfResp.status()).toBe(200);
    expect(pdfResp.headers()["content-type"]).toContain("application/pdf");
    const pdfBytes = await pdfResp.body();
    expect(pdfBytes.subarray(0, 4).toString()).toBe("%PDF");
  });
});
