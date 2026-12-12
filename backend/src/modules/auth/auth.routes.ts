import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { getEnv } from "../../config/env.js";
import { AppError, ErrorResponseSchema } from "../../lib/errors.js";
import { hashPassword, verifyPassword } from "../../lib/hashing.js";
import { prisma } from "../../lib/prisma.js";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_IDLE_TIMEOUT_MS,
  createSessionToken,
  CUSTOMER_COOKIE_NAME,
  CUSTOMER_SESSION_TTL_MS,
} from "../../lib/session.js";
import { verifyTotpToken } from "../../lib/totp.js";
import { requireAdmin, requireCustomer } from "../../plugins/auth-guards.js";
import { ensureCsrfCookie } from "../../plugins/csrf.js";

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

export const AuthUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: z.enum(["CUSTOMER", "ADMIN"]),
});

const RegisterBodySchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(120),
  email: z.string().email("Valid email required"),
  phone: z.string().max(30).optional().default(""),
  company: z.string().max(160).optional().default(""),
  city: z.string().max(100).optional().default(""),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

const CustomerLoginBodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const AdminLoginBodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  totpCode: z.string().optional(),
});

async function recordFailedAttempt(userId: string, currentCount: number): Promise<void> {
  const nextFailures = currentCount + 1;
  await prisma.user.update({
    where: { id: userId },
    data: {
      failedLoginCount: nextFailures,
      lockedUntil:
        nextFailures >= MAX_FAILED_ATTEMPTS
          ? new Date(Date.now() + LOCKOUT_MS)
          : null,
    },
  });
}

export async function registerAuthRoutes(app: FastifyInstance): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>();

  // Customer Register
  r.post(
    "/api/v1/customer/auth/register",
    {
      config: {
        rateLimit: { max: 15, timeWindow: "1 minute" },
      },
      schema: {
        tags: ["Customer"],
        summary: "Register a new customer account",
        body: RegisterBodySchema,
        response: {
          201: z.object({ user: AuthUserSchema }),
          400: ErrorResponseSchema,
          409: ErrorResponseSchema,
          429: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      const env = getEnv();
      const email = req.body.email.trim().toLowerCase();
      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) {
        throw new AppError(
          409,
          "EMAIL_EXISTS",
          "An account with this email already exists."
        );
      }

      const passwordHash = await hashPassword(req.body.password);
      const user = await prisma.user.create({
        data: {
          name: req.body.name.trim(),
          email,
          phone: req.body.phone.trim() || null,
          company: req.body.company.trim() || null,
          city: req.body.city.trim() || null,
          passwordHash,
          role: "CUSTOMER",
        },
        select: { id: true, name: true, email: true, role: true },
      });

      // Associate any earlier guest enquiries with the same email
      await prisma.enquiry.updateMany({
        where: { email, userId: null },
        data: { userId: user.id },
      });

      const token = createSessionToken(
        { id: user.id, role: "CUSTOMER", name: user.name, email: user.email },
        env.customerSecret,
        CUSTOMER_SESSION_TTL_MS
      );
      reply.setCookie(CUSTOMER_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: env.isHttps,
        maxAge: Math.floor(CUSTOMER_SESSION_TTL_MS / 1000),
      });

      return reply.status(201).send({
        user: { id: user.id, name: user.name, email: user.email, role: "CUSTOMER" },
      });
    }
  );

  // Customer Login
  r.post(
    "/api/v1/customer/auth/login",
    {
      config: {
        rateLimit: { max: 20, timeWindow: "15 minutes" },
      },
      schema: {
        tags: ["Customer"],
        summary: "Sign in as a customer",
        body: CustomerLoginBodySchema,
        response: {
          200: z.object({ user: AuthUserSchema }),
          401: ErrorResponseSchema,
          429: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      const env = getEnv();
      const email = req.body.email.trim().toLowerCase();
      const user = await prisma.user.findUnique({ where: { email } });

      // Cross-role isolation: generic error for unknown user or ADMIN account
      if (!user || user.role !== "CUSTOMER") {
        throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
      }

      if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
        throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
      }

      const valid = await verifyPassword(req.body.password, user.passwordHash);
      if (!valid) {
        await recordFailedAttempt(user.id, user.failedLoginCount);
        throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
      }

      if (user.failedLoginCount > 0 || user.lockedUntil) {
        await prisma.user.update({
          where: { id: user.id },
          data: { failedLoginCount: 0, lockedUntil: null },
        });
      }

      const token = createSessionToken(
        { id: user.id, role: "CUSTOMER", name: user.name, email: user.email },
        env.customerSecret,
        CUSTOMER_SESSION_TTL_MS
      );
      reply.setCookie(CUSTOMER_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: env.isHttps,
        maxAge: Math.floor(CUSTOMER_SESSION_TTL_MS / 1000),
      });

      return {
        user: { id: user.id, name: user.name, email: user.email, role: "CUSTOMER" as const },
      };
    }
  );

  // Customer Logout
  r.post(
    "/api/v1/customer/auth/logout",
    {
      schema: {
        tags: ["Customer"],
        summary: "Sign out customer session",
        response: {
          200: z.object({ ok: z.literal(true) }),
        },
      },
    },
    async (_req, reply) => {
      reply.clearCookie(CUSTOMER_COOKIE_NAME, { path: "/" });
      return { ok: true as const };
    }
  );

  // Customer Me
  r.get(
    "/api/v1/customer/auth/me",
    {
      schema: {
        tags: ["Customer"],
        summary: "Get current authenticated customer",
        response: {
          200: z.object({ user: AuthUserSchema }),
          401: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      ensureCsrfCookie(req, reply);
      const customer = await requireCustomer(req);
      return { user: customer };
    }
  );

  // Admin Login
  r.post(
    "/api/v1/admin/auth/login",
    {
      config: {
        rateLimit: { max: 20, timeWindow: "15 minutes" },
      },
      schema: {
        tags: ["Admin"],
        summary: "Sign in to admin console",
        body: AdminLoginBodySchema,
        response: {
          200: z.object({ user: AuthUserSchema }),
          401: ErrorResponseSchema,
          429: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      const env = getEnv();
      const email = req.body.email.trim().toLowerCase();
      const user = await prisma.user.findUnique({ where: { email } });

      // Cross-role isolation: generic error for unknown user or CUSTOMER account
      if (!user || user.role !== "ADMIN") {
        throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
      }

      if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
        throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
      }

      const valid = await verifyPassword(req.body.password, user.passwordHash);
      if (!valid) {
        await recordFailedAttempt(user.id, user.failedLoginCount);
        throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
      }

      const settings = await prisma.companySettings.findUnique({
        where: { singletonKey: "default" },
        select: { adminTwoFactorEnabled: true },
      });
      if (settings?.adminTwoFactorEnabled && user.totpEnabled && user.totpSecret) {
        const supplied = (req.body.totpCode ?? "").trim();
        if (!supplied) {
          throw new AppError(
            401,
            "2FA_REQUIRED",
            "Enter the 6-digit authenticator code configured on your admin account."
          );
        }
        if (!verifyTotpToken(user.totpSecret, supplied)) {
          throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
        }
      }

      if (user.failedLoginCount > 0 || user.lockedUntil) {
        await prisma.user.update({
          where: { id: user.id },
          data: { failedLoginCount: 0, lockedUntil: null },
        });
      }

      const token = createSessionToken(
        { id: user.id, role: "ADMIN", name: user.name, email: user.email },
        env.adminSecret,
        ADMIN_IDLE_TIMEOUT_MS
      );
      reply.setCookie(ADMIN_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: env.isHttps,
        maxAge: Math.floor(ADMIN_IDLE_TIMEOUT_MS / 1000),
      });

      return {
        user: { id: user.id, name: user.name, email: user.email, role: "ADMIN" as const },
      };
    }
  );

  // Admin Logout
  r.post(
    "/api/v1/admin/auth/logout",
    {
      schema: {
        tags: ["Admin"],
        summary: "Sign out admin session",
        response: {
          200: z.object({ ok: z.literal(true) }),
        },
      },
    },
    async (_req, reply) => {
      reply.clearCookie(ADMIN_COOKIE_NAME, { path: "/" });
      return { ok: true as const };
    }
  );

  // Admin Me
  r.get(
    "/api/v1/admin/auth/me",
    {
      schema: {
        tags: ["Admin"],
        summary: "Get current authenticated admin",
        response: {
          200: z.object({ user: AuthUserSchema }),
          401: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      ensureCsrfCookie(req, reply);
      const admin = await requireAdmin(req, reply);
      return { user: admin };
    }
  );
}
