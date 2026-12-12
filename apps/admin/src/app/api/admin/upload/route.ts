import { NextRequest, NextResponse } from "next/server";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { requireAdmin } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const formData = await req.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "File is required" }, { status: 400 });
  }

  if (file.size > 10 * 1024 * 1024) {
    return NextResponse.json({ error: "File must be <= 10 MB" }, { status: 400 });
  }

  const ext = path.extname(file.name).toLowerCase();
  if (![".webp", ".png", ".jpg", ".jpeg", ".svg"].includes(ext)) {
    return NextResponse.json(
      { error: "Allowed formats: .webp, .png, .jpg, .jpeg, .svg" },
      { status: 400 }
    );
  }

  const safeName = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const adminUploadDir = path.join(process.cwd(), "public", "uploads", "products");
  await mkdir(adminUploadDir, { recursive: true });
  await writeFile(path.join(adminUploadDir, safeName), buffer);

  // Sync uploaded asset to the sibling web public directory when running in workspace monorepo
  const webUploadDir = path.resolve(process.cwd(), "..", "web", "public", "uploads", "products");
  try {
    await mkdir(webUploadDir, { recursive: true });
    await writeFile(path.join(webUploadDir, safeName), buffer);
  } catch {
    // Non-fatal if web app lives on a separate host/container
  }

  return NextResponse.json({ url: `/uploads/products/${safeName}` }, { status: 201 });
}
