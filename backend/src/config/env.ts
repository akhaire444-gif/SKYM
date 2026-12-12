import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const BACKEND_ROOT = path.resolve(__dirname, "..", "..");

let envLoaded = false;

export function loadBackendEnv(): void {
  if (envLoaded || process.env.SKIP_DOTENV === "true") return;
  envLoaded = true;
  const candidates = [
    path.join(BACKEND_ROOT, ".env"),
    path.resolve(BACKEND_ROOT, "..", ".env"),
  ];
  for (const envPath of candidates) {
    if (!fs.existsSync(envPath)) continue;
    for (const rawLine of fs.readFileSync(envPath, "utf-8").split(/\r?\n/)) {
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
}

loadBackendEnv();

export function assertSafeDemoMode(): void {
  if (process.env.NODE_ENV === "production" && process.env.DEMO_MODE === "true") {
    throw new Error(
      "FATAL: Refusing to boot backend with DEMO_MODE=true when NODE_ENV=production."
    );
  }
}

export function isDemoModeEnabled(): boolean {
  assertSafeDemoMode();
  return process.env.NODE_ENV !== "production" && process.env.DEMO_MODE === "true";
}

export function getEnv() {
  loadBackendEnv();
  assertSafeDemoMode();

  const isProd = process.env.NODE_ENV === "production";
  const customerSecret =
    process.env.CUSTOMER_SESSION_SECRET ||
    process.env.AUTH_SECRET ||
    (isProd ? "" : "dev-customer-secret-change-in-production-32chars");
  const adminSecret =
    process.env.ADMIN_SESSION_SECRET ||
    process.env.ADMIN_AUTH_SECRET ||
    (isProd ? "" : "dev-admin-secret-change-in-production-32chars");
  const signedFileSecret =
    process.env.SIGNED_FILE_SECRET ||
    (isProd ? "" : "dev-signed-file-secret-change-in-production");

  if (isProd && (!customerSecret || !adminSecret || !signedFileSecret)) {
    throw new Error(
      "FATAL: CUSTOMER_SESSION_SECRET, ADMIN_SESSION_SECRET, and SIGNED_FILE_SECRET must be set in production."
    );
  }
  if (customerSecret === adminSecret) {
    throw new Error(
      "FATAL: CUSTOMER_SESSION_SECRET and ADMIN_SESSION_SECRET must be distinct."
    );
  }

  const publicOrigin = process.env.PUBLIC_ORIGIN || "http://localhost:3000";
  const uploadDirRaw = process.env.UPLOAD_DIR || "./uploads";
  const uploadDir = path.isAbsolute(uploadDirRaw)
    ? uploadDirRaw
    : path.resolve(BACKEND_ROOT, uploadDirRaw);

  return {
    nodeEnv: process.env.NODE_ENV || "development",
    isProd,
    host: process.env.BACKEND_HOST || "127.0.0.1",
    port: Number(process.env.BACKEND_PORT || 4000),
    customerSecret,
    adminSecret,
    signedFileSecret,
    publicOrigin,
    isHttps: isProd && publicOrigin.startsWith("https://"),
    uploadDir,
    demoMode: isDemoModeEnabled(),
  };
}
