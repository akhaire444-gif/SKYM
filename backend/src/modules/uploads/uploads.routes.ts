import path from "node:path";
import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { getEnv } from "../../config/env.js";
import { AppError, ErrorResponseSchema } from "../../lib/errors.js";
import { verifySignedFileToken } from "../../lib/session.js";
import { readOptionalAdmin, requireAdmin } from "../../plugins/auth-guards.js";
import { contentTypeForFilename, storageAdapter } from "./storage.adapter.js";

const ALLOWED_IMAGE_EXTS = new Set([".webp", ".png", ".jpg", ".jpeg", ".svg"]);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export async function registerUploadRoutes(app: FastifyInstance): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>();

  r.post(
    "/api/v1/admin/uploads",
    {
      schema: {
        tags: ["Admin"],
        summary: "Upload a product or catalogue image",
        response: {
          201: z.object({ url: z.string() }),
          400: ErrorResponseSchema,
          401: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      await requireAdmin(req, reply);
      const data = await req.file().catch(() => null);
      if (!data) {
        throw new AppError(400, "FILE_REQUIRED", "Multipart file field is required.");
      }

      const ext = path.extname(data.filename || "").toLowerCase();
      if (!ALLOWED_IMAGE_EXTS.has(ext)) {
        throw new AppError(
          400,
          "INVALID_FILE_TYPE",
          "Allowed formats: .webp, .png, .jpg, .jpeg, .svg"
        );
      }

      const buffer = await data.toBuffer();
      if (buffer.length === 0) {
        throw new AppError(400, "EMPTY_FILE", "Uploaded file is empty.");
      }
      if (buffer.length > MAX_UPLOAD_BYTES) {
        throw new AppError(400, "FILE_TOO_LARGE", "File must be <= 10 MB.");
      }

      const saved = await storageAdapter.save("products", data.filename || `upload${ext}`, buffer);
      return reply.status(201).send({ url: saved.relativePath });
    }
  );

  // Public product images uploaded via admin
  r.get(
    "/files/products/:filename",
    {
      schema: {
        tags: ["Files"],
        summary: "Serve uploaded product image",
        params: z.object({ filename: z.string() }),
        response: {
          200: z.unknown(),
          400: ErrorResponseSchema,
          404: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      const { filename } = req.params;
      const buf = await storageAdapter.read("products", filename);
      const mime = contentTypeForFilename(filename);
      reply.header("Content-Type", mime);
      reply.header("X-Content-Type-Options", "nosniff");
      reply.header("Cache-Control", "public, max-age=31536000, immutable");
      if (mime === "image/svg+xml") {
        reply.header("Content-Security-Policy", "default-src 'none'; sandbox");
      }
      return reply.send(buf);
    }
  );

  // Private enquiry attachments: require signed short-lived URL OR active admin session
  r.get(
    "/files/enquiries/:filename",
    {
      schema: {
        tags: ["Files"],
        summary: "Serve private enquiry attachment via signed URL or admin session",
        params: z.object({ filename: z.string() }),
        querystring: z.object({
          expires: z.string().optional(),
          token: z.string().optional(),
        }),
        response: {
          200: z.unknown(),
          401: ErrorResponseSchema,
          403: ErrorResponseSchema,
          404: ErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      const { filename } = req.params;
      const { expires, token } = req.query;
      const env = getEnv();
      const filePath = `/files/enquiries/${filename}`;
      const hasValidSignature = verifySignedFileToken(
        filePath,
        expires,
        token,
        env.signedFileSecret
      );
      const admin = hasValidSignature ? null : readOptionalAdmin(req, reply);

      if (!hasValidSignature && !admin) {
        throw new AppError(403, "FORBIDDEN", "Signed URL or admin authorization required.");
      }

      const buf = await storageAdapter.read("enquiries", filename);
      const mime = contentTypeForFilename(filename);
      reply.header("Content-Type", mime);
      reply.header("X-Content-Type-Options", "nosniff");
      reply.header("Content-Disposition", `attachment; filename="${path.basename(filename)}"`);
      reply.header("Cache-Control", "private, no-store");
      return reply.send(buf);
    }
  );
}
