import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@skym/db";
import { checkRateLimit } from "@skym/catalogue";

const RegisterSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(120),
  email: z.string().email("Valid email required"),
  phone: z.string().max(30).optional().default(""),
  company: z.string().max(160).optional().default(""),
  city: z.string().max(100).optional().default(""),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = checkRateLimit(`register:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests. Try again shortly." }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  const parsed = RegisterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const email = parsed.data.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      { error: "An account with this email already exists." },
      { status: 409 }
    );
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const user = await prisma.user.create({
    data: {
      name: parsed.data.name.trim(),
      email,
      phone: parsed.data.phone.trim() || null,
      company: parsed.data.company.trim() || null,
      city: parsed.data.city.trim() || null,
      passwordHash,
      role: "CUSTOMER", // always enforce CUSTOMER on public registration
    },
    select: { id: true, name: true, email: true, role: true },
  });

  // Associate any earlier guest enquiries with the same email
  await prisma.enquiry.updateMany({
    where: { email, userId: null },
    data: { userId: user.id },
  });

  return NextResponse.json({ user }, { status: 201 });
}
