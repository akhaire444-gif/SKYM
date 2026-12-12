import fs from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";
import { PHASE_PRODUCTION_SERVER } from "next/constants";

function loadRootEnv() {
  const rootEnv = path.resolve(process.cwd(), "../../.env");
  if (!fs.existsSync(rootEnv)) return;
  for (const rawLine of fs.readFileSync(rootEnv, "utf-8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

export default function createAdminConfig(phase: string): NextConfig {
  loadRootEnv();

  if (
    phase === PHASE_PRODUCTION_SERVER &&
    process.env.NODE_ENV === "production" &&
    process.env.DEMO_MODE === "true"
  ) {
    throw new Error(
      "FATAL: Refusing to start @skym/admin with DEMO_MODE=true when NODE_ENV=production."
    );
  }

  return {
    basePath: "/admin",
    transpilePackages: ["@skym/db", "@skym/catalogue", "@skym/pdf"],
    images: {
      formats: ["image/avif", "image/webp"],
      dangerouslyAllowSVG: true,
      contentDispositionType: "attachment",
      contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    },
    serverExternalPackages: ["@react-pdf/renderer", "bcryptjs"],
    async headers() {
      return [
        {
          source: "/:path*",
          headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
        },
      ];
    },
  };
}
