import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@skym/db";
import { recordAuditLog } from "@skym/db";

const BulkSchema = z.object({
  ids: z.array(z.string().min(1)).min(1),
  status: z.enum(["PUBLISHED", "DRAFT"]),
});

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const parsed = BulkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const res = await prisma.product.updateMany({
    where: { id: { in: parsed.data.ids } },
    data: { status: parsed.data.status },
  });

  await recordAuditLog({
    userId: admin.id,
    action: "BULK_STATUS_PRODUCTS",
    entityType: "Product",
    entityId: parsed.data.ids.join(","),
    summary: `Set ${res.count} product families to ${parsed.data.status}`,
  });

  return NextResponse.json({ updated: res.count });
}
