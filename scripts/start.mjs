import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { startGateway } from "../gateway/gateway.mjs";

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  for (const rawLine of fs.readFileSync(filePath, "utf-8").split(/\r?\n/)) {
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

loadEnvFile(path.resolve(process.cwd(), ".env"));
loadEnvFile(path.resolve(process.cwd(), "backend", ".env"));

if (process.env.NODE_ENV === "production" && process.env.DEMO_MODE === "true") {
  console.error("FATAL: Refusing to start with DEMO_MODE=true when NODE_ENV=production.");
  process.exit(1);
}

const backendProc = spawn(
  "corepack",
  ["pnpm", "--filter", "@skym/backend", "start"],
  { stdio: "inherit", shell: true }
);

const webProc = spawn(
  "corepack",
  ["pnpm", "--filter", "@skym/web", "start"],
  { stdio: "inherit", shell: true }
);

const adminProc = spawn(
  "corepack",
  ["pnpm", "--filter", "@skym/admin", "start"],
  { stdio: "inherit", shell: true }
);

const children = [backendProc, webProc, adminProc];

function shutdown() {
  for (const child of children) {
    if (!child.killed) child.kill();
  }
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

for (const child of children) {
  child.on("exit", (code) => {
    if (code && code !== 0) {
      console.error(`Upstream process exited with code ${code}`);
      shutdown();
    }
  });
}

async function waitForUrl(url) {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(url);
      if (res.status < 500) return true;
    } catch {
      // keep polling
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  return false;
}

const [backendReady, webReady, adminReady] = await Promise.all([
  waitForUrl("http://127.0.0.1:4000/api/v1/public/health"),
  waitForUrl("http://127.0.0.1:3002/"),
  waitForUrl("http://127.0.0.1:3001/admin/login"),
]);

if (!backendReady || !webReady || !adminReady) {
  console.error("Timed out waiting for backend/web/admin production servers.");
  shutdown();
}

await startGateway();
console.log("\nOpen http://localhost:3000\n");
