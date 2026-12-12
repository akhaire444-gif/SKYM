import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@skym/db";
import { checkRateLimit } from "@skym/catalogue";

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

const CredentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const isHttps =
  process.env.NODE_ENV === "production" &&
  (process.env.AUTH_URL ?? "").startsWith("https://");

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET,
  trustHost: true,
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login?as=customer",
  },
  cookies: {
    sessionToken: {
      name: "skym_web_session",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: isHttps,
      },
    },
  },
  providers: [
    Credentials({
      name: "Customer Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(rawCredentials) {
        const parsed = CredentialsSchema.safeParse(rawCredentials);
        if (!parsed.success) return null;

        const email = parsed.data.email.trim().toLowerCase();
        const rl = checkRateLimit(`web-login:${email}`, 5, LOCKOUT_MS);
        if (!rl.allowed) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        // Cross-role isolation: never allow ADMIN accounts through the customer form
        if (!user || user.role !== "CUSTOMER") return null;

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
      if (user) {
        token.id = user.id;
        token.role = (user as { role?: string }).role ?? "CUSTOMER";
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.id ?? "");
        session.user.role = String(token.role ?? "CUSTOMER") as "ADMIN" | "CUSTOMER";
      }
      return session;
    },
  },
});

export async function requireUser() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "CUSTOMER") {
    return null;
  }
  return session.user;
}
