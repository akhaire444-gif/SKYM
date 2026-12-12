import fs from "node:fs";
import path from "node:path";
import { BACKEND_ROOT } from "../config/env.js";
import { buildApp } from "../app.js";

async function generate() {
  process.env.SKIP_DOTENV = process.env.SKIP_DOTENV || "false";
  const app = await buildApp();
  await app.ready();
  const spec = app.swagger();
  const outPath = path.join(BACKEND_ROOT, "openapi.json");
  fs.writeFileSync(outPath, JSON.stringify(spec, null, 2) + "\n", "utf-8");
  await app.close();
  console.log(`Generated OpenAPI spec at ${outPath}`);
}

generate().catch((err) => {
  console.error("Failed to generate OpenAPI spec:", err);
  process.exit(1);
});
