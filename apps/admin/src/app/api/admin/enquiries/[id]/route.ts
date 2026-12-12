import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@skym/db";
import { recordAuditLog } from "@skym/db";

const UpdateEnquirySchema = z.object({
  status: z.enum(["NEW", "IN_REVIEW", "QUOTED", "CLOSED"]),
  internalNotes: z.string().max(4000).default(""),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = UpdateEnquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const updated = await prisma.enquiry.update({
    where: { id },
    data: {
      status: parsed.data.status,
      internalNotes: parsed.data.internalNotes,
    },
  });

  await recordAuditLog({
    userId: admin.id,
    action: "UPDATE_ENQUIRY",
    entityType: "Enquiry",
    entityId: updated.id,
    summary: `Updated enquiry ${updated.ref} status to ${updated.status}`,
  });

  return NextResponse.json({ enquiry: updated });
}
