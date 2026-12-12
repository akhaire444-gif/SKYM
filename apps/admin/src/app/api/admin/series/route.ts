import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@skym/db";
import { recordAuditLog } from "@skym/db";

const SeriesSchema = z.object({
  code: z.string().min(1).max(20).transform((s) => s.trim().toUpperCase()),
  name: z.string().min(2).max(80),
});

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const parsed = SeriesSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid series payload" }, { status: 400 });
  }

  const created = await prisma.series.upsert({
    where: { code: parsed.data.code },
    update: { name: parsed.data.name.trim() },
    create: { code: parsed.data.code, name: parsed.data.name.trim() },
  });

  await recordAuditLog({
    userId: admin.id,
    action: "UPSERT_SERIES",
    entityType: "Series",
    entityId: created.id,
    summary: `Saved series ${created.code}`,
  });

  return NextResponse.json({ series: created }, { status: 201 });
}
