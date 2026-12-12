import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@skym/db";
import { recordAuditLog } from "@skym/db";

const CategorySchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2).max(120),
  slug: z.string().min(2).max(120).regex(/^[a-z0-9-]+$/),
  description: z.string().max(500).default(""),
  order: z.number().int().min(0).default(0),
});

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const parsed = CategorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid category data" }, { status: 400 });
  }

  const { id, name, slug, description, order } = parsed.data;
  if (id) {
    const updated = await prisma.category.update({
      where: { id },
      data: { name: name.trim(), slug: slug.trim(), description: description.trim(), order },
    });
    await recordAuditLog({
      userId: admin.id,
      action: "UPDATE_CATEGORY",
      entityType: "Category",
      entityId: updated.id,
      summary: `Updated category ${updated.name}`,
    });
    return NextResponse.json({ category: updated });
  }

  const created = await prisma.category.create({
    data: { name: name.trim(), slug: slug.trim(), description: description.trim(), order },
  });
  await recordAuditLog({
    userId: admin.id,
    action: "CREATE_CATEGORY",
    entityType: "Category",
    entityId: created.id,
    summary: `Created category ${created.name}`,
  });
  return NextResponse.json({ category: created }, { status: 201 });
}
