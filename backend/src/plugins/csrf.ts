import crypto from "node:crypto";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { getEnv } from "../config/env.js";
import { AppError } from "../lib/errors.js";
import { CSRF_COOKIE_NAME } from "../lib/session.js";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function ensureCsrfCookie(req: FastifyRequest, reply: FastifyReply): string {
  const existing = req.cookies?.[CSRF_COOKIE_NAME];
  if (existing && existing.length >= 16) {
    return existing;
  }
  const token = crypto.randomBytes(24).toString("hex");
  const env = getEnv();
  reply.setCookie(CSRF_COOKIE_NAME, token, {
    httpOnly: false,
    sameSite: "lax",
    path: "/",
    secure: env.isHttps,
  });
  return token;
}

export function registerCsrfProtection(app: FastifyInstance): void {
  app.addHook("preHandler", async (req) => {
    if (!MUTATING_METHODS.has(req.method)) return;
    if (!req.url.startsWith("/api/v1/")) return;

    const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
    const headerRaw = req.headers["x-csrf-token"];
    const headerToken = Array.isArray(headerRaw) ? headerRaw[0] : headerRaw;

    if (!cookieToken || !headerToken) {
      throw new AppError(403, "CSRF_INVALID", "Missing CSRF token.");
    }

    const a = Buffer.from(cookieToken);
    const b = Buffer.from(headerToken);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      throw new AppError(403, "CSRF_INVALID", "Invalid CSRF token.");
    }
  });
}
