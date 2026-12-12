import bcrypt from "bcryptjs";
import { prisma, Prisma } from "../src/lib/prisma.js";
import { DEMO_ACCOUNTS } from "../src/config/constants.js";
import { loadBackendEnv } from "../src/config/env.js";

loadBackendEnv();

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to seed demo data when NODE_ENV=production.");
  }

  console.log("Seeding SKYM demo accounts and sample operational records (isDemo: true)...");

  // 1. Seed the 4 demo accounts with real bcrypt password hashes
  const userIdsByEmail = new Map<string, string>();
  for (const acc of DEMO_ACCOUNTS) {
    const passwordHash = await bcrypt.hash(acc.password, 12);
    const isFirstCust = acc.email === "customer1.demo@skym.local";
    const user = await prisma.user.upsert({
      where: { email: acc.email },
      update: {
        name: acc.name,
        role: acc.role,
        isDemo: true,
        passwordHash,
        failedLoginCount: 0,
        lockedUntil: null,
        company:
          acc.role === "CUSTOMER"
            ? isFirstCust
              ? "Sample Works Pvt Ltd"
              : "Test Manufacturing Unit"
            : "SKYM TECH SOLUTIONS",
        phone: acc.role === "CUSTOMER" ? (isFirstCust ? "9000000001" : "9000000002") : null,
        city: acc.role === "CUSTOMER" ? (isFirstCust ? "Pune (Sample)" : "Nashik (Sample)") : null,
      },
      create: {
        name: acc.name,
        email: acc.email,
        passwordHash,
        role: acc.role,
        isDemo: true,
        company:
          acc.role === "CUSTOMER"
            ? isFirstCust
              ? "Sample Works Pvt Ltd"
              : "Test Manufacturing Unit"
            : "SKYM TECH SOLUTIONS",
        phone: acc.role === "CUSTOMER" ? (isFirstCust ? "9000000001" : "9000000002") : null,
        city: acc.role === "CUSTOMER" ? (isFirstCust ? "Pune (Sample)" : "Nashik (Sample)") : null,
      },
    });
    userIdsByEmail.set(acc.email, user.id);
  }

  // 2. Look up real catalogue products & variants only
  const findVariant = async (skuPrefix: string) =>
    prisma.variant.findFirst({
      where: { sku: { contains: skuPrefix }, product: { status: "PUBLISHED" } },
      include: { product: true },
    });

  const vLy = await findVariant("LY-1314");
  const vFy = await findVariant("29100G");
  const vLevel = await findVariant("W018-40F");
  const vPulley = await findVariant("PC 25");
  const vMl = await findVariant("ML-1321");
  const vGd = await findVariant("GD-G31011");
  const puRollerProduct = await prisma.product.findUnique({
    where: { slug: "pu-rollers" },
    include: { variants: { take: 1 } },
  });

  if (!vLy || !vFy || !puRollerProduct) {
    throw new Error("Catalogue must be seeded before running db:seed:demo.");
  }

  const cust1Id = userIdsByEmail.get("customer1.demo@skym.local")!;
  const cust2Id = userIdsByEmail.get("customer2.demo@skym.local")!;

  // 3. Seed 8 demo enquiries across NEW / IN_REVIEW / QUOTED / CLOSED
  const demoEnquiries = [
    {
      ref: "DEMO-ENQ-001",
      type: "QUOTE" as const,
      status: "NEW" as const,
      userId: cust1Id,
      contactName: "Demo Customer One",
      companyName: "Sample Works Pvt Ltd",
      phone: "9000000001",
      email: "customer1.demo@skym.local",
      city: "Pune (Sample)",
      message: "[DEMO] Sample shop-floor trolley caster replacement enquiry.",
      files: [],
      internalNotes: "DEMO record for local workflow testing.",
      items: [{ productId: vLy.productId, variantId: vLy.id, qty: 8, note: "Swivel heavy-duty sample batch" }],
    },
    {
      ref: "DEMO-ENQ-002",
      type: "QUOTE" as const,
      status: "NEW" as const,
      userId: cust2Id,
      contactName: "Demo Customer Two",
      companyName: "Test Manufacturing Unit",
      phone: "9000000002",
      email: "customer2.demo@skym.local",
      city: "Nashik (Sample)",
      message: "[DEMO] Sample levelling caster enquiry for machine frame.",
      files: [],
      internalNotes: "",
      items: vLevel
        ? [{ productId: vLevel.productId, variantId: vLevel.id, qty: 4, note: "4-wheel assembly sample" }]
        : [{ productId: vFy.productId, variantId: vFy.id, qty: 12, note: "Medium duty sample" }],
    },
    {
      ref: "DEMO-ENQ-003",
      type: "QUOTE" as const,
      status: "IN_REVIEW" as const,
      userId: cust1Id,
      contactName: "Demo Customer One",
      companyName: "Sample Works Pvt Ltd",
      phone: "9000000001",
      email: "customer1.demo@skym.local",
      city: "Pune (Sample)",
      message: "[DEMO] Anti-skid PU caster comparison for indoor assembly carts.",
      files: [],
      internalNotes: "[DEMO] Checking dispatch schedule.",
      items: [{ productId: vFy.productId, variantId: vFy.id, qty: 20, note: "Double ball bearing sample" }],
    },
    {
      ref: "DEMO-ENQ-004",
      type: "CUSTOM_DEVELOPMENT" as const,
      status: "IN_REVIEW" as const,
      userId: cust2Id,
      contactName: "Demo Customer Two",
      companyName: "Test Manufacturing Unit",
      phone: "9000000002",
      email: "customer2.demo@skym.local",
      city: "Nashik (Sample)",
      message:
        "[DEMO] Custom PU Roller — Part: Drive Roller; Dimensions: OD 120 x ID 40 x L 200 mm; Material: Cast PU on MS Core; Hardness: 85 Shore A; Qty: 10.",
      files: [
        {
          name: "demo-roller-drawing-placeholder.pdf",
          url: "/products/pu-rollers/placeholder.svg",
          note: "DEMO placeholder attachment",
        },
      ],
      internalNotes: "[DEMO] Pending drawing review against p.7 application limits.",
      items: [
        {
          productId: puRollerProduct.id,
          variantId: puRollerProduct.variants[0]?.id ?? null,
          qty: 10,
          note: "Custom PU roller sample request",
        },
      ],
    },
    {
      ref: "DEMO-ENQ-005",
      type: "QUOTE" as const,
      status: "QUOTED" as const,
      userId: cust1Id,
      contactName: "Demo Customer One",
      companyName: "Sample Works Pvt Ltd",
      phone: "9000000001",
      email: "customer1.demo@skym.local",
      city: "Pune (Sample)",
      message: "[DEMO] Extra heavy duty ML nylon caster enquiry (Draft quotation attached).",
      files: [],
      internalNotes: "[DEMO] Draft quotation created with placeholder pricing.",
      items: vMl
        ? [{ productId: vMl.productId, variantId: vMl.id, qty: 4, note: "Heavy load fixture" }]
        : [{ productId: vLy.productId, variantId: vLy.id, qty: 4, note: "Heavy load fixture" }],
    },
    {
      ref: "DEMO-ENQ-006",
      type: "QUOTE" as const,
      status: "QUOTED" as const,
      userId: cust1Id,
      contactName: "Demo Customer One",
      companyName: "Sample Works Pvt Ltd",
      phone: "9000000001",
      email: "customer1.demo@skym.local",
      city: "Pune (Sample)",
      message: "[DEMO] Cast iron PU heavy duty caster batch enquiry (Sent quotation ready).",
      files: [],
      internalNotes: "[DEMO] Sent placeholder quotation available in My Enquiries.",
      items: [{ productId: vLy.productId, variantId: vLy.id, qty: 6, note: "With brake/swivel check" }],
    },
    {
      ref: "DEMO-ENQ-007",
      type: "QUOTE" as const,
      status: "CLOSED" as const,
      userId: cust2Id,
      contactName: "Demo Customer Two",
      companyName: "Test Manufacturing Unit",
      phone: "9000000002",
      email: "customer2.demo@skym.local",
      city: "Nashik (Sample)",
      message: "[DEMO] Medium duty TPP nylon caster sample enquiry.",
      files: [],
      internalNotes: "[DEMO] Closed after sample evaluation.",
      items: vGd
        ? [{ productId: vGd.productId, variantId: vGd.id, qty: 16, note: "Flat surface caster" }]
        : [{ productId: vFy.productId, variantId: vFy.id, qty: 16, note: "Medium duty" }],
    },
    {
      ref: "DEMO-ENQ-008",
      type: "GENERAL" as const,
      status: "CLOSED" as const,
      userId: cust1Id,
      contactName: "Demo Customer One",
      companyName: "Sample Works Pvt Ltd",
      phone: "9000000001",
      email: "customer1.demo@skym.local",
      city: "Pune (Sample)",
      message: "[DEMO] Poultry pulley dimension confirmation enquiry.",
      files: [],
      internalNotes: "[DEMO] Resolved.",
      items: vPulley
        ? [{ productId: vPulley.productId, variantId: vPulley.id, qty: 24, note: "PC 25 pulley" }]
        : [{ productId: vFy.productId, variantId: vFy.id, qty: 24, note: "Standard" }],
    },
  ];

  const enquiryIdsByRef = new Map<string, string>();
  for (const enq of demoEnquiries) {
    const record = await prisma.enquiry.upsert({
      where: { ref: enq.ref },
      update: {
        status: enq.status,
        isDemo: true,
        userId: enq.userId,
        contactName: enq.contactName,
        companyName: enq.companyName,
        phone: enq.phone,
        email: enq.email,
        city: enq.city,
        message: enq.message,
        files: enq.files as Prisma.InputJsonValue,
        internalNotes: enq.internalNotes,
      },
      create: {
        ref: enq.ref,
        type: enq.type,
        status: enq.status,
        isDemo: true,
        userId: enq.userId,
        contactName: enq.contactName,
        companyName: enq.companyName,
        phone: enq.phone,
        email: enq.email,
        city: enq.city,
        message: enq.message,
        files: enq.files as Prisma.InputJsonValue,
        internalNotes: enq.internalNotes,
      },
    });
    await prisma.enquiryItem.deleteMany({ where: { enquiryId: record.id } });
    await prisma.enquiryItem.createMany({
      data: enq.items.map((item) => ({
        enquiryId: record.id,
        productId: item.productId,
        variantId: item.variantId,
        qty: item.qty,
        note: item.note,
      })),
    });
    enquiryIdsByRef.set(enq.ref, record.id);
  }

  // 4. Seed 2 demo quotations (1 DRAFT, 1 SENT) with clear placeholder unit prices
  const validUntil = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
  const demoQuotes = [
    {
      ref: "DEMO-QT-001",
      enquiryRef: "DEMO-ENQ-005",
      status: "DRAFT" as const,
      customerName: "Demo Customer One",
      customerCompany: "Sample Works Pvt Ltd",
      customerPhone: "9000000001",
      customerEmail: "customer1.demo@skym.local",
      customerCity: "Pune (Sample)",
      notes: "DEMO PLACEHOLDER QUOTATION (DRAFT) — Unit prices are non-commercial placeholders.",
      lines: [
        {
          variantId: (vMl ?? vLy).id,
          sku: (vMl ?? vLy).printedCode || (vMl ?? vLy).sku,
          description: `${(vMl ?? vLy).product.name} [DEMO PLACEHOLDER PRICE]`,
          qty: 4,
          unitPrice: 100,
        },
      ],
    },
    {
      ref: "DEMO-QT-002",
      enquiryRef: "DEMO-ENQ-006",
      status: "SENT" as const,
      customerName: "Demo Customer One",
      customerCompany: "Sample Works Pvt Ltd",
      customerPhone: "9000000001",
      customerEmail: "customer1.demo@skym.local",
      customerCity: "Pune (Sample)",
      notes: "DEMO PLACEHOLDER QUOTATION (SENT) — Unit prices are non-commercial placeholders.",
      lines: [
        {
          variantId: vLy.id,
          sku: vLy.printedCode || vLy.sku,
          description: `${vLy.product.name} [DEMO PLACEHOLDER PRICE]`,
          qty: 6,
          unitPrice: 250,
        },
      ],
    },
  ];

  for (const q of demoQuotes) {
    const enquiryId = enquiryIdsByRef.get(q.enquiryRef) ?? null;
    const record = await prisma.quotation.upsert({
      where: { ref: q.ref },
      update: {
        enquiryId,
        isDemo: true,
        status: q.status,
        customerName: q.customerName,
        customerCompany: q.customerCompany,
        customerPhone: q.customerPhone,
        customerEmail: q.customerEmail,
        customerCity: q.customerCity,
        validUntil,
        gstRate: 18,
        notes: q.notes,
      },
      create: {
        ref: q.ref,
        enquiryId,
        isDemo: true,
        status: q.status,
        customerName: q.customerName,
        customerCompany: q.customerCompany,
        customerPhone: q.customerPhone,
        customerEmail: q.customerEmail,
        customerCity: q.customerCity,
        validUntil,
        gstRate: 18,
        notes: q.notes,
      },
    });
    await prisma.quotationLine.deleteMany({ where: { quotationId: record.id } });
    await prisma.quotationLine.createMany({
      data: q.lines.map((line, idx) => ({
        quotationId: record.id,
        variantId: line.variantId,
        sku: line.sku,
        description: line.description,
        qty: line.qty,
        unitPrice: line.unitPrice,
        order: idx + 1,
      })),
    });
  }

  console.log(
    `Demo seed complete: ${DEMO_ACCOUNTS.length} accounts, ${demoEnquiries.length} enquiries, ${demoQuotes.length} quotations.`
  );
}

main()
  .catch((err) => {
    console.error("Demo seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
