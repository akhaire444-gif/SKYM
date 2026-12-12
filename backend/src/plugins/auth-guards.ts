import type { FastifyReply, FastifyRequest } from "fastify";
import { getEnv } from "../config/env.js";
import { AppError } from "../lib/errors.js";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_IDLE_TIMEOUT_MS,
  CUSTOMER_COOKIE_NAME,
  refreshAdminSessionToken,
  verifySessionToken,
  type SessionTokenPayload,
} from "../lib/session.js";

export interface AuthenticatedActor {
  id: string;
  role: "CUSTOMER" | "ADMIN";
  name: string;
  email: string;
}

declare module "fastify" {
  interface FastifyRequest {
    customer?: AuthenticatedActor;
    admin?: AuthenticatedActor;
  }
}

function toActor(payload: SessionTokenPayload): AuthenticatedActor {
  return {
    id: payload.sub,
    role: payload.role,
    name: payload.name,
    email: payload.email,
  };
}

export function readOptionalCustomer(req: FastifyRequest): AuthenticatedActor | null {
  const env = getEnv();
  const token = req.cookies?.[CUSTOMER_COOKIE_NAME];
  const payload = verifySessionToken(token, env.customerSecret, "CUSTOMER");
  if (!payload) return null;
  const actor = toActor(payload);
  req.customer = actor;
  return actor;
}

export async function requireCustomer(req: FastifyRequest): Promise<AuthenticatedActor> {
  const actor = readOptionalCustomer(req);
  if (!actor) {
    throw new AppError(401, "UNAUTHORIZED", "Customer authentication required.");
  }
  return actor;
}

export function readOptionalAdmin(
  req: FastifyRequest,
  reply?: FastifyReply
): AuthenticatedActor | null {
  const env = getEnv();
  const token = req.cookies?.[ADMIN_COOKIE_NAME];
  const payload = verifySessionToken(
    token,
    env.adminSecret,
    "ADMIN",
    ADMIN_IDLE_TIMEOUT_MS
  );
  if (!payload) return null;

  // Slide idle window if close to update threshold (> 5 minutes since lastActive)
  if (reply && Date.now() - payload.lastActive > 5 * 60 * 1000) {
    const refreshed = refreshAdminSessionToken(payload, env.adminSecret);
    reply.setCookie(ADMIN_COOKIE_NAME, refreshed, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: env.isHttps,
      maxAge: Math.floor(ADMIN_IDLE_TIMEOUT_MS / 1000),
    });
  }

  const actor = toActor(payload);
  req.admin = actor;
  return actor;
}

export async function requireAdmin(
  req: FastifyRequest,
  reply: FastifyReply
): Promise<AuthenticatedActor> {
  const actor = readOptionalAdmin(req, reply);
  if (!actor) {
    throw new AppError(401, "UNAUTHORIZED", "Admin authentication required.");
  }
  return actor;
}
