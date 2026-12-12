import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@skym/db";
import { VARIANT_TYPE_LABELS } from "@skym/catalogue";

const CartItemInputSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().nullable().optional(),
  qty: z.number().int().min(1).max(99999),
  note: z.string().max(500).optional(),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ items: [] });
  }

  const rows = await prisma.quoteCartItem.findMany({
    where: { userId: session.user.id },
    include: {
      product: {
        include: { images: { orderBy: { order: "asc" }, take: 1 } },
      },
      variant: true,
    },
    orderBy: { createdAt: "asc" },
  });

  const items = rows.map((r) => ({
    key: r.variantId || r.productId,
    productId: r.productId,
    productSlug: r.product.slug,
    productName: r.product.name,
    variantId: r.variantId,
    sku: r.variant?.sku ?? "CUSTOM",
    printedCode: r.variant?.printedCode ?? null,
    typeLabel: r.variant ? VARIANT_TYPE_LABELS[r.variant.type] ?? r.variant.type : "Custom",
    loadKg: r.variant?.loadKg ?? null,
    wheelDiameterMm: r.variant?.wheelDiameterMm ?? null,
    imageUrl: r.product.images[0]?.url ?? null,
    qty: r.qty,
    note: r.note,
  }));

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = CartItemInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const { productId, variantId, qty, note } = parsed.data;
  const existing = await prisma.quoteCartItem.findFirst({
    where: {
      userId: session.user.id,
      productId,
      variantId: variantId ?? null,
    },
  });

  if (existing) {
    await prisma.quoteCartItem.update({
      where: { id: existing.id },
      data: { qty, note: note ?? existing.note },
    });
  } else {
    await prisma.quoteCartItem.create({
      data: {
        userId: session.user.id,
        productId,
        variantId: variantId ?? null,
        qty,
        note: note ?? "",
      },
    });
  }

  return NextResponse.json({ ok: true });
}

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = CartItemInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const { productId, variantId, qty, note } = parsed.data;
  await prisma.quoteCartItem.updateMany({
    where: {
      userId: session.user.id,
      productId,
      variantId: variantId ?? null,
    },
    data: {
      qty,
      ...(note !== undefined ? { note } : {}),
    },
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  if (body?.clearAll) {
    await prisma.quoteCartItem.deleteMany({ where: { userId: session.user.id } });
    return NextResponse.json({ ok: true });
  }

  const productId = typeof body?.productId === "string" ? body.productId : null;
  const variantId = typeof body?.variantId === "string" ? body.variantId : null;
  if (!productId) {
    return NextResponse.json({ error: "Missing productId" }, { status: 400 });
  }

  await prisma.quoteCartItem.deleteMany({
    where: {
      userId: session.user.id,
      productId,
      variantId,
    },
  });

  return NextResponse.json({ ok: true });
}
