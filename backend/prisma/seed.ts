import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { prisma, Prisma } from "../src/lib/prisma.js";
import { hashPassword } from "../src/lib/hashing.js";
import { CatalogueSchema } from "../src/modules/catalogue/catalogue.schema.js";

const currentDir = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  const cataloguePath = path.resolve(currentDir, "../data/catalogue.json");
  const raw = JSON.parse(fs.readFileSync(cataloguePath, "utf-8"));
  const catalogue = CatalogueSchema.parse(raw);

  console.log(
    `Seeding SKYM catalogue: ${catalogue.categories.length} categories, ${catalogue.series.length} series, ${catalogue.products.length} product families...`
  );

  // 1. Company Settings singleton (leave email, gstin, quotationTerms blank until owner fills them)
  await prisma.companySettings.upsert({
    where: { singletonKey: "default" },
    update: {},
    create: {
      singletonKey: "default",
      companyName: catalogue.company.name,
      subtitle: catalogue.company.subtitle,
      motto: catalogue.company.motto,
      slogan: catalogue.company.slogan,
      address: catalogue.company.address,
      puMobile: catalogue.company.puMobile,
      castersMobile: catalogue.company.castersMobile,
      email: "",
      gstin: "",
      logoUrl: "/brand/skym-logo.webp",
      defaultGstRate: 18,
      quotationTerms: "",
    },
  });

  // 2. Categories (idempotent upsert)
  const categoryMap = new Map<string, string>();
  for (const cat of catalogue.categories) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        description: cat.description,
        order: cat.order,
      },
      create: {
        slug: cat.slug,
        name: cat.name,
        description: cat.description,
        order: cat.order,
      },
    });
    categoryMap.set(cat.slug, record.id);
  }

  // 3. Series (idempotent upsert)
  const seriesMap = new Map<string, string>();
  for (const s of catalogue.series) {
    const record = await prisma.series.upsert({
      where: { code: s.code },
      update: { name: s.name },
      create: { code: s.code, name: s.name },
    });
    seriesMap.set(s.code, record.id);
  }

  // 4. Products, Images, SpecColumns, Variants (idempotent upsert)
  let variantCount = 0;
  for (const p of catalogue.products) {
    const categoryId = categoryMap.get(p.categorySlug);
    if (!categoryId) {
      throw new Error(`Missing category ${p.categorySlug} for ${p.slug}`);
    }
    const seriesId = p.seriesCode ? seriesMap.get(p.seriesCode) ?? null : null;

    const productRecord = await prisma.product.upsert({
      where: { slug: p.slug },
      update: {
        name: p.name,
        seriesId,
        seriesTags: p.seriesTags,
        categoryId,
        section: p.section,
        description: p.description,
        features: p.features,
        applications: p.applications,
        warrantyBadge: p.warrantyBadge,
        sourcePage: p.sourcePage,
        status: p.status,
      },
      create: {
        slug: p.slug,
        name: p.name,
        seriesId,
        seriesTags: p.seriesTags,
        categoryId,
        section: p.section,
        description: p.description,
        features: p.features,
        applications: p.applications,
        warrantyBadge: p.warrantyBadge,
        sourcePage: p.sourcePage,
        status: p.status,
        seoTitle: `${p.name} | SKYM TECH SOLUTIONS`,
        seoDescription: p.description,
      },
    });

    // Replace images & spec columns cleanly per seed run
    await prisma.productImage.deleteMany({ where: { productId: productRecord.id } });
    await prisma.productImage.createMany({
      data: p.images.map((im) => ({
        productId: productRecord.id,
        url: im.url,
        alt: im.alt,
        order: im.order,
        isPlaceholder: Boolean(im.isPlaceholder),
      })),
    });

    for (const col of p.specColumns) {
      await prisma.specColumn.upsert({
        where: { productId_key: { productId: productRecord.id, key: col.key } },
        update: { label: col.label, unit: col.unit, order: col.order },
        create: {
          productId: productRecord.id,
          key: col.key,
          label: col.label,
          unit: col.unit,
          order: col.order,
        },
      });
    }

    for (const v of p.variants) {
      variantCount++;
      await prisma.variant.upsert({
        where: { uniqueKey: v.uniqueKey },
        update: {
          productId: productRecord.id,
          sku: v.sku,
          printedCode: v.printedCode,
          codeIsGenerated: v.codeIsGenerated,
          type: v.type,
          wheelMaterial: v.wheelMaterial,
          wheelDiameterMm: v.wheelDiameterMm,
          loadKg: v.loadKg,
          specs: v.specs as Prisma.InputJsonValue,
          rawSpecs: v.rawSpecs as Prisma.InputJsonValue,
          needsVerification: v.needsVerification,
          verificationNote: v.verificationNote,
        },
        create: {
          productId: productRecord.id,
          uniqueKey: v.uniqueKey,
          sku: v.sku,
          printedCode: v.printedCode,
          codeIsGenerated: v.codeIsGenerated,
          type: v.type,
          wheelMaterial: v.wheelMaterial,
          wheelDiameterMm: v.wheelDiameterMm,
          loadKg: v.loadKg,
          specs: v.specs as Prisma.InputJsonValue,
          rawSpecs: v.rawSpecs as Prisma.InputJsonValue,
          needsVerification: v.needsVerification,
          verificationNote: v.verificationNote,
        },
      });
    }
  }

  // 5. Seed Admin User from environment variables (no default passwords in code)
  const adminEmail = process.env.ADMIN_SEED_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_SEED_PASSWORD;
  const adminName = process.env.ADMIN_SEED_NAME?.trim() || "SKYM Administrator";

  if (adminEmail && adminPassword) {
    const passwordHash = await hashPassword(adminPassword);
    await prisma.user.upsert({
      where: { email: adminEmail },
      update: { name: adminName, role: "ADMIN" },
      create: {
        name: adminName,
        email: adminEmail,
        passwordHash,
        role: "ADMIN",
      },
    });
    console.log(`Admin user ensured for ${adminEmail}`);
  } else {
    console.warn("ADMIN_SEED_EMAIL or ADMIN_SEED_PASSWORD not set; skipping admin seed.");
  }

  console.log(`Seed complete: ${catalogue.products.length} families, ${variantCount} variants.`);
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
