import type { FastifyInstance } from "fastify";
import { hasZodFastifySchemaValidationErrors } from "fastify-type-provider-zod";
import { AppError, errorBody } from "../lib/errors.js";
import { Prisma } from "../lib/prisma.js";

export function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler((err, _req, reply) => {
    if (err instanceof AppError) {
      return reply
        .status(err.statusCode)
        .send(errorBody(err.code, err.message, err.fieldErrors));
    }

    if (hasZodFastifySchemaValidationErrors(err)) {
      const fieldErrors: Record<string, string[]> = {};
      for (const issue of err.validation) {
        const key = issue.instancePath?.replace(/^\//, "").replace(/\//g, ".") || "_root";
        if (!fieldErrors[key]) fieldErrors[key] = [];
        fieldErrors[key].push(issue.message || "Invalid value");
      }
      return reply
        .status(400)
        .send(errorBody("VALIDATION_ERROR", "Validation failed", fieldErrors));
    }

    const fastifyErr = err as { statusCode?: number; code?: string; message?: string };
    if (fastifyErr.statusCode === 429) {
      return reply
        .status(429)
        .send(
          errorBody(
            "RATE_LIMITED",
            fastifyErr.message || "Too many requests. Please wait and try again."
          )
        );
    }

    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (err.code === "P2002") {
        return reply
          .status(409)
          .send(errorBody("CONFLICT", "A record with this unique value already exists."));
      }
      if (err.code === "P2025") {
        return reply.status(404).send(errorBody("NOT_FOUND", "Resource not found."));
      }
    }

    if (fastifyErr.statusCode && fastifyErr.statusCode >= 400 && fastifyErr.statusCode < 500) {
      return reply
        .status(fastifyErr.statusCode)
        .send(errorBody(fastifyErr.code || "BAD_REQUEST", fastifyErr.message || "Request failed"));
    }

    app.log.error(err);
    return reply
      .status(500)
      .send(errorBody("INTERNAL_ERROR", "An unexpected server error occurred."));
  });

  app.setNotFoundHandler((_req, reply) => {
    return reply.status(404).send(errorBody("NOT_FOUND", "Endpoint not found."));
  });
}
