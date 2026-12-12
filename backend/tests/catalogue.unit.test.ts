import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  calculateQuotationTotals,
  formatVariantDisplayCode,
} from "../src/config/constants.js";
import { assertSafeDemoMode, BACKEND_ROOT } from "../src/config/env.js";
import { CatalogueSchema } from "../src/modules/catalogue/catalogue.schema.js";

describe("Catalogue JSON integrity", () => {
  const raw = JSON.parse(
    fs.readFileSync(path.join(BACKEND_ROOT, "data", "catalogue.json"), "utf-8")
  );
  const catalogue = CatalogueSchema.parse(raw);

  it("contains all 10 categories, 5 series, 49 families, and 356 variants", () => {
    expect(catalogue.categories).toHaveLength(10);
    expect(catalogue.series).toHaveLength(5);
    expect(catalogue.products).toHaveLength(49);
    const totalVariants = catalogue.products.reduce(
      (sum, p) => sum + p.variants.length,
      0
    );
    expect(totalVariants).toBe(356);
  });

  it("assigns distinct uniqueKeys for duplicate printed codes (FY vs ML 29100YP)", () => {
    const keys = new Set<string>();
    const duplicates29100 = [];
    for (const p of catalogue.products) {
      for (const v of p.variants) {
        expect(keys.has(v.uniqueKey)).toBe(false);
        keys.add(v.uniqueKey);
        if (v.printedCode === "29100YP") {
          duplicates29100.push(v.uniqueKey);
        }
      }
    }
    expect(duplicates29100).toHaveLength(2);
  });

  it("applies warrantyBadge only on the 8 printed catalogue families", () => {
    const badged = catalogue.products.filter((p) => p.warrantyBadge);
    expect(badged).toHaveLength(8);
  });

  it("excludes page 2 marketplace roller screenshot via placeholder SVG", () => {
    const rollers = catalogue.products.find((p) => p.slug === "pu-rollers");
    expect(rollers).toBeDefined();
    expect(rollers?.images[0]?.isPlaceholder).toBe(true);
    expect(rollers?.images[0]?.url).toBe("/products/pu-rollers/placeholder.svg");
  });
});

describe("Quotation GST & formatting helpers", () => {
  it("computes subtotal, CGST/SGST split, and grand total accurately", () => {
    const totals = calculateQuotationTotals(
      [
        { qty: 4, unitPrice: 1450 },
        { qty: 2, unitPrice: 800 },
      ],
      18
    );
    expect(totals.subtotal).toBe(7400);
    expect(totals.cgstRate).toBe(9);
    expect(totals.sgstRate).toBe(9);
    expect(totals.cgst).toBe(666);
    expect(totals.sgst).toBe(666);
    expect(totals.totalGst).toBe(1332);
    expect(totals.grandTotal).toBe(8732);
  });

  it("formats generated variant codes cleanly as Code on request", () => {
    expect(
      formatVariantDisplayCode({
        sku: "ZIGMA-SL-150-FIX",
        printedCode: null,
        codeIsGenerated: true,
      })
    ).toBe("Code on request");

    expect(
      formatVariantDisplayCode({
        sku: "29100G",
        printedCode: "29100G",
        codeIsGenerated: false,
      })
    ).toBe("29100G");
  });
});

describe("Production demo safety guard", () => {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevDemo = process.env.DEMO_MODE;

  afterEach(() => {
    process.env.NODE_ENV = prevNodeEnv;
    process.env.DEMO_MODE = prevDemo;
  });

  it("refuses to boot when NODE_ENV=production and DEMO_MODE=true", () => {
    process.env.NODE_ENV = "production";
    process.env.DEMO_MODE = "true";
    expect(() => assertSafeDemoMode()).toThrow(/DEMO_MODE=true/);
  });
});
