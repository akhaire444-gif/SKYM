import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const errors = [];

const SOURCE_EXTS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"]);

function walk(dir, skipDirs = new Set(["node_modules", ".next", "dist", ".git"])) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skipDirs.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walk(full, skipDirs));
    } else {
      out.push(full);
    }
  }
  return out;
}

const FORBIDDEN_IN_FRONTEND = [
  /from\s+["'][^"']*backend\//,
  /from\s+["']@skym\/backend/,
  /from\s+["']@prisma\/client/,
  /from\s+["']prisma["']/,
  /from\s+["']@skym\/db/,
  /from\s+["']@skym\/pdf/,
  /from\s+["']@skym\/catalogue/,
  /from\s+["']bcryptjs["']/,
  /from\s+["']next-auth/,
  /require\(["']@prisma\/client["']\)/,
  /DATABASE_URL/,
  /CUSTOMER_SESSION_SECRET/,
  /ADMIN_SESSION_SECRET/,
  /SIGNED_FILE_SECRET/,
  /ADMIN_SEED_PASSWORD/,
];

for (const file of walk(path.join(root, "frontend"))) {
  if (!SOURCE_EXTS.has(path.extname(file))) continue;
  const content = fs.readFileSync(file, "utf-8");
  for (const pattern of FORBIDDEN_IN_FRONTEND) {
    if (pattern.test(content)) {
      errors.push(`Forbidden frontend reference (${pattern}) in ${path.relative(root, file)}`);
    }
  }
}

const FORBIDDEN_IN_BACKEND = [
  /from\s+["'][^"']*frontend\//,
  /from\s+["']@skym\/web/,
  /from\s+["']@skym\/admin/,
  /from\s+["']@skym\/api-client/,
  /from\s+["']@skym\/shared-types/,
];

for (const file of walk(path.join(root, "backend"))) {
  if (!SOURCE_EXTS.has(path.extname(file))) continue;
  const content = fs.readFileSync(file, "utf-8");
  for (const pattern of FORBIDDEN_IN_BACKEND) {
    if (pattern.test(content)) {
      errors.push(`Forbidden backend cross-import (${pattern}) in ${path.relative(root, file)}`);
    }
  }
}

// Check frontend/web and frontend/admin do not import from each other
for (const app of ["web", "admin"]) {
  const other = app === "web" ? "admin" : "web";
  for (const file of walk(path.join(root, "frontend", app))) {
    if (!SOURCE_EXTS.has(path.extname(file))) continue;
    const content = fs.readFileSync(file, "utf-8");
    if (new RegExp(`(from\\s+|require\\()[\"'][^\"']*(@skym/${other}|frontend/${other})`).test(content)) {
      errors.push(`Cross-frontend import between web and admin in ${path.relative(root, file)}`);
    }
  }
}

// Bundle secret scan (if --bundles or built .next exists)
const checkBundles = process.argv.includes("--bundles");
if (checkBundles) {
  const backendEnvPath = path.join(root, "backend", ".env");
  const secretValues = [];
  if (fs.existsSync(backendEnvPath)) {
    for (const line of fs.readFileSync(backendEnvPath, "utf-8").split(/\r?\n/)) {
      const t = line.trim();
      if (!t || t.startsWith("#")) continue;
      const eq = t.indexOf("=");
      if (eq <= 0) continue;
      const key = t.slice(0, eq).trim();
      let val = t.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (
        [
          "CUSTOMER_SESSION_SECRET",
          "ADMIN_SESSION_SECRET",
          "SIGNED_FILE_SECRET",
          "ADMIN_SEED_PASSWORD",
        ].includes(key) &&
        val.length >= 8
      ) {
        secretValues.push({ key, val });
      }
    }
  }

  for (const app of ["web", "admin"]) {
    const nextDir = path.join(root, "frontend", app, ".next");
    if (!fs.existsSync(nextDir)) continue;
    for (const file of walk(nextDir, new Set(["cache"]))) {
      const ext = path.extname(file);
      if (![".js", ".mjs", ".cjs", ".html", ".json"].includes(ext)) continue;
      const content = fs.readFileSync(file, "utf-8");
      for (const { key, val } of secretValues) {
        if (content.includes(val)) {
          errors.push(`SECRET LEAK (${key} value) found in ${path.relative(root, file)}`);
        }
      }
      if (file.includes(`${path.sep}static${path.sep}`)) {
        for (const key of [
          "CUSTOMER_SESSION_SECRET",
          "ADMIN_SESSION_SECRET",
          "SIGNED_FILE_SECRET",
          "ADMIN_SEED_PASSWORD",
          "DATABASE_URL",
        ]) {
          if (content.includes(key)) {
            errors.push(`Secret identifier (${key}) found in client bundle ${path.relative(root, file)}`);
          }
        }
      }
    }
  }
}

if (errors.length > 0) {
  console.error("Boundary / Security check failed:");
  for (const err of errors) console.error("  -", err);
  process.exit(1);
}

console.log(
  checkBundles
    ? "Boundary & frontend bundle secret checks passed."
    : "Import & module boundary checks passed."
);
