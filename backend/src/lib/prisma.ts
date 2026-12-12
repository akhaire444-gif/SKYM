import path from "node:path";
import { PrismaClient, Prisma, VariantType } from "@prisma/client";
import { BACKEND_ROOT, loadBackendEnv } from "../config/env.js";

function resolveDatabaseUrl(): string | undefined {
  loadBackendEnv();
  const envUrl = process.env.DATABASE_URL;
  if (!envUrl || envUrl === "file:./dev.db" || envUrl === "file:dev.db") {
    const dbPath = path.join(BACKEND_ROOT, "prisma", "dev.db").replace(/\\/g, "/");
    return `file:${dbPath}`;
  }
  return envUrl;
}

const resolvedUrl = resolveDatabaseUrl();
if (resolvedUrl) {
  process.env.DATABASE_URL = resolvedUrl;
}

const globalForPrisma = globalThis as unknown as {
  skymPrisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.skymPrisma ??
  new PrismaClient({
    ...(resolvedUrl ? { datasources: { db: { url: resolvedUrl } } } : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.skymPrisma = prisma;
}

export { Prisma, VariantType };
