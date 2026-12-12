import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { z } from "zod";
import { prisma } from "@skym/db";
import { checkRateLimit } from "@skym/catalogue";

const IDLE_TIMEOUT_SECONDS = 8 * 60 * 60; // 8 hours
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

class TwoFactorRequiredError extends CredentialsSignin {
  code = "2FA_REQUIRED";
}

const AdminCredentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  totpCode: z.string().optional(),
});

function base32ToBuffer(secret: string): Buffer {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const cleaned = secret.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = "";
  for (const ch of cleaned) {
    const idx = alphabet.indexOf(ch);
    if (idx >= 0) bits += idx.toString(2).padStart(5, "0");
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  return Buffer.from(bytes);
}

export function verifyTotpToken(secret: string, token: string): boolean {
  const code = token.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(code) || !secret) return false;
  const key = base32ToBuffer(secret);
  const currentStep = Math.floor(Date.now() / 1000 / 30);

  for (const offset of [-1, 0, 1]) {
    const counter = Buffer.alloc(8);
    counter.writeBigUInt64BE(BigInt(currentStep + offset));
    const hmac = crypto.createHmac("sha1", key).update(counter).digest();
    const pos = hmac[hmac.length - 1] & 0x0f;
    const bin =
      ((hmac[pos] & 0x7f) << 24) |
      ((hmac[pos + 1] & 0xff) << 16) |
      ((hmac[pos + 2] & 0xff) << 8) |
      (hmac[pos + 3] & 0xff);
    const otp = String(bin % 1_000_000).padStart(6, "0");
    if (crypto.timingSafeEqual(Buffer.from(otp), Buffer.from(code))) {
      return true;
    }
  }
  return false;
}

const isHttps =
  process.env.NODE_ENV === "production" &&
  (process.env.ADMIN_AUTH_URL ?? "").startsWith("https://");

export const { handlers, auth, signIn, signOut } = NextAuth({
  basePath: "/api/auth",
  secret: process.env.ADMIN_AUTH_SECRET,
  trustHost: true,
  session: {
    strategy: "jwt",
    maxAge: IDLE_TIMEOUT_SECONDS,
    updateAge: 15 * 60,
  },
  pages: {
    signIn: "/admin/login",
  },
  cookies: {
    sessionToken: {
      name: "skym_admin_session",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/admin",
        secure: isHttps,
      },
    },
  },
  providers: [
    Credentials({
      name: "Admin Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        totpCode: { label: "2FA Code", type: "text" },
      },
      async authorize(rawCredentials) {
        const parsed = AdminCredentialsSchema.safeParse(rawCredentials);
        if (!parsed.success) return null;

        const email = parsed.data.email.trim().toLowerCase();
        const rl = checkRateLimit(`admin-login:${email}`, 5, LOCKOUT_MS);
        if (!rl.allowed) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        // Cross-role isolation: never allow CUSTOMER accounts in admin console
        if (!user || user.role !== "ADMIN") return null;

        if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
          return null;
        }

        const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!valid) {
          const nextFailures = user.failedLoginCount + 1;
          await prisma.user.update({
            where: { id: user.id },
            data: {
              failedLoginCount: nextFailures,
              lockedUntil:
                nextFailures >= MAX_FAILED_ATTEMPTS
                  ? new Date(Date.now() + LOCKOUT_MS)
                  : null,
            },
          });
          return null;
        }

        const settings = await prisma.companySettings.findUnique({
          where: { singletonKey: "default" },
          select: { adminTwoFactorEnabled: true },
        });
        if (settings?.adminTwoFactorEnabled && user.totpEnabled && user.totpSecret) {
          const supplied = (parsed.data.totpCode ?? "").trim();
          if (!supplied) {
            throw new TwoFactorRequiredError();
          }
          if (!verifyTotpToken(user.totpSecret, supplied)) {
            return null;
          }
        }

        if (user.failedLoginCount > 0 || user.lockedUntil) {
          await prisma.user.update({
            where: { id: user.id },
            data: { failedLoginCount: 0, lockedUntil: null },
          });
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      const now = Date.now();
      if (user) {
        token.id = user.id;
        token.role = (user as { role?: string }).role ?? "CUSTOMER";
        token.lastActive = now;
        token.expired = false;
        return token;
      }
      if (
        typeof token.lastActive === "number" &&
        now - token.lastActive > IDLE_TIMEOUT_SECONDS * 1000
      ) {
        token.expired = true;
      } else {
        token.lastActive = now;
      }
      return token;
    },
    async session({ session, token }) {
      if (token.expired) {
        (session as { expired?: boolean }).expired = true;
        if (session.user) {
          session.user.id = "";
        }
        return session;
      }
      if (session.user) {
        session.user.id = String(token.id ?? "");
        session.user.role = String(token.role ?? "CUSTOMER") as "ADMIN" | "CUSTOMER";
      }
      return session;
    },
  },
});

export async function requireAdmin() {
  const session = await auth();
  if (
    !session?.user?.id ||
    session.user.role !== "ADMIN" ||
    (session as { expired?: boolean }).expired
  ) {
    return null;
  }
  return session.user;
}
