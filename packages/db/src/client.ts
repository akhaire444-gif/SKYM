import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const prismaDir = path.resolve(currentDir, "..", "prisma");
const rootEnvPath = path.resolve(currentDir, "..", "..", "..", ".env");

function ensureRootEnvLoaded() {
  if (!fs.existsSync(rootEnvPath)) return;
  const content = fs.readFileSync(rootEnvPath, "utf-8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

function resolveDatabaseUrl(): string | undefined {
  ensureRootEnvLoaded();
  const envUrl = process.env.DATABASE_URL;
  if (!envUrl || envUrl === "file:./dev.db" || envUrl === "file:dev.db") {
    const dbPath = path.join(prismaDir, "dev.db").replace(/\\/g, "/");
    return `file:${dbPath}`;
  }
  return envUrl;
}

const resolvedUrl = resolveDatabaseUrl();
if (resolvedUrl) {
  process.env.DATABASE_URL = resolvedUrl;
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(resolvedUrl ? { datasources: { db: { url: resolvedUrl } } } : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
