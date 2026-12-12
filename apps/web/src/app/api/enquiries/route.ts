import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { auth } from "@/lib/auth";
import { prisma } from "@skym/db";
import { checkRateLimit } from "@skym/catalogue";

const EnquiryItemSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().nullable().optional(),
  qty: z.number().int().min(1).max(99999),
  note: z.string().max(500).optional(),
});

const EnquirySubmitSchema = z.object({
  type: z.enum(["QUOTE", "CUSTOM_DEVELOPMENT", "GENERAL"]).default("QUOTE"),
  contactName: z.string().min(2, "Name is required").max(120),
  companyName: z.string().max(160).optional().default(""),
  phone: z.string().min(7, "Phone number is required").max(30),
  email: z.union([z.string().email("Invalid email address"), z.literal("")]).optional().default(""),
  city: z.string().max(100).optional().default(""),
  message: z.string().max(4000).optional().default(""),
  website: z.string().optional().default(""), // honeypot
  items: z.array(EnquiryItemSchema).optional().default([]),
  customSpecs: z
    .object({
      partApplication: z.string().max(300).optional(),
      dimensions: z.string().max(300).optional(),
      material: z.string().max(300).optional(),
      hardness: z.string().max(200).optional(),
      operatingConditions: z.string().max(500).optional(),
      quantity: z.string().max(200).optional(),
      qualityDocuments: z.string().max(300).optional(),
    })
    .optional(),
});

function generateRef(prefix: string) {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `${prefix}-${y}${m}-${rand}`;
}

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "local";

  const rl = checkRateLimit(`enquiry:${ip}`, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many enquiry submissions. Please wait a minute and try again." },
      { status: 429 }
    );
  }

  const contentType = req.headers.get("content-type") || "";
  let payload: unknown;
  const uploadedFiles: Array<{ name: string; url: string; size: number }> = [];

  if (contentType.includes("multipart/form-data")) {
    const formData = await req.formData();
    const rawJson = formData.get("payload");
    if (typeof rawJson !== "string") {
      return NextResponse.json({ error: "Invalid form payload" }, { status: 400 });
    }
    try {
      payload = JSON.parse(rawJson);
    } catch {
      return NextResponse.json({ error: "Malformed JSON payload" }, { status: 400 });
    }

    const fileEntries = formData.getAll("files");
    const uploadDir = path.join(process.cwd(), "public", "uploads", "enquiries");
    await mkdir(uploadDir, { recursive: true });

    for (const f of fileEntries.slice(0, 3)) {
      if (!(f instanceof File) || f.size === 0) continue;
      if (f.size > 10 * 1024 * 1024) {
        return NextResponse.json(
          { error: `File ${f.name} exceeds 10 MB limit.` },
          { status: 400 }
        );
      }
      const ext = path.extname(f.name).toLowerCase();
      if (![".pdf", ".png", ".jpg", ".jpeg", ".webp", ".dxf", ".dwg", ".step", ".stp"].includes(ext)) {
        return NextResponse.json(
          { error: `Unsupported file format: ${f.name}` },
          { status: 400 }
        );
      }
      const safeName = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`;
      const buf = Buffer.from(await f.arrayBuffer());
      await writeFile(path.join(uploadDir, safeName), buf);
      uploadedFiles.push({
        name: f.name,
        url: `/uploads/enquiries/${safeName}`,
        size: f.size,
      });
    }
  } else {
    payload = await req.json().catch(() => null);
  }

  const parsed = EnquirySubmitSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;

  // Honeypot check: silently accept bots without storing spam
  if (data.website && data.website.trim().length > 0) {
    return NextResponse.json({ ref: "RECEIVED", id: "honeypot" }, { status: 201 });
  }

  const session = await auth();
  const sessionCustomer =
    session?.user?.id && session.user.role === "CUSTOMER"
      ? await prisma.user.findUnique({
          where: { id: session.user.id },
          select: { id: true, isDemo: true },
        })
      : null;

  let combinedMessage = data.message.trim();
  if (data.type === "CUSTOM_DEVELOPMENT" && data.customSpecs) {
    const specLines = Object.entries(data.customSpecs)
      .filter(([, val]) => val && val.trim().length > 0)
      .map(([k, val]) => `${k}: ${val}`);
    if (specLines.length > 0) {
      combinedMessage = [specLines.join("\n"), combinedMessage]
        .filter(Boolean)
        .join("\n\nAdditional Notes:\n");
    }
  }

  // Filter items to valid DB productIds
  const validItems: Array<{
    productId: string;
    variantId: string | null;
    qty: number;
    note: string;
  }> = [];

  if (data.items.length > 0) {
    const productIds = Array.from(new Set(data.items.map((i) => i.productId)));
    const existingProducts = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true },
    });
    const validProductSet = new Set(existingProducts.map((p) => p.id));

    for (const item of data.items) {
      if (!validProductSet.has(item.productId)) continue;
      validItems.push({
        productId: item.productId,
        variantId: item.variantId ?? null,
        qty: item.qty,
        note: item.note ?? "",
      });
    }
  }

  const ref = generateRef(data.type === "CUSTOM_DEVELOPMENT" ? "PU" : "ENQ");

  const created = await prisma.enquiry.create({
    data: {
      ref,
      type: data.type,
      status: "NEW",
      isDemo: Boolean(sessionCustomer?.isDemo),
      userId: sessionCustomer?.id ?? null,
      contactName: data.contactName.trim(),
      companyName: data.companyName.trim(),
      phone: data.phone.trim(),
      email: data.email.trim().toLowerCase(),
      city: data.city.trim(),
      message: combinedMessage,
      files: uploadedFiles,
      items:
        validItems.length > 0
          ? {
              create: validItems,
            }
          : undefined,
    },
  });

  return NextResponse.json(
    { id: created.id, ref: created.ref, status: created.status },
    { status: 201 }
  );
}
