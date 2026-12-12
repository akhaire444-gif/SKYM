import type { FastifyInstance } from "fastify";
import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import multipart from "@fastify/multipart";
import rateLimit from "@fastify/rate-limit";
import { getEnv } from "../config/env.js";

export async function registerSecurityPlugins(app: FastifyInstance): Promise<void> {
  const env = getEnv();

  await app.register(cookie);

  await app.register(helmet, {
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: "same-origin" },
  });

  const allowedOrigins = new Set([
    env.publicOrigin,
    "http://localhost:3000",
    "http://127.0.0.1:3000",
  ]);

  await app.register(cors, {
    credentials: true,
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.has(origin)) {
        cb(null, true);
        return;
      }
      cb(new Error("CORS origin not allowed"), false);
    },
  });

  await app.register(multipart, {
    limits: {
      fileSize: 10 * 1024 * 1024, // 10 MB per file
      files: 5,
      fields: 20,
    },
  });

  await app.register(rateLimit, {
    global: false,
    errorResponseBuilder: (_req, context) => ({
      statusCode: 429,
      error: {
        code: "RATE_LIMITED",
        message: `Too many requests. Retry after ${Math.ceil(context.ttl / 1000)} seconds.`,
      },
    }),
  });

  // Enforce noindex on all admin API responses
  app.addHook("onSend", async (req, reply) => {
    if (req.url.startsWith("/api/v1/admin")) {
      reply.header("X-Robots-Tag", "noindex, nofollow");
    }
  });
}
