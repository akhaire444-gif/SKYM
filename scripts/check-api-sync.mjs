import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const root = process.cwd();
const openapiPath = path.join(root, "backend", "openapi.json");
const schemaDtsPath = path.join(root, "frontend", "shared", "api-client", "src", "schema.d.ts");

const beforeOpenapi = fs.existsSync(openapiPath) ? fs.readFileSync(openapiPath, "utf-8") : "";
const beforeDts = fs.existsSync(schemaDtsPath) ? fs.readFileSync(schemaDtsPath, "utf-8") : "";

execSync("corepack pnpm api:gen", { stdio: "inherit" });

const afterOpenapi = fs.existsSync(openapiPath) ? fs.readFileSync(openapiPath, "utf-8") : "";
const afterDts = fs.existsSync(schemaDtsPath) ? fs.readFileSync(schemaDtsPath, "utf-8") : "";

if (beforeOpenapi !== afterOpenapi || beforeDts !== afterDts) {
  console.error(
    "ERROR: Generated OpenAPI spec or frontend/shared/api-client is out of date. Run `pnpm api:gen` and commit the updated files."
  );
  process.exit(1);
}

console.log("OpenAPI spec and frontend/shared/api-client are in sync.");
