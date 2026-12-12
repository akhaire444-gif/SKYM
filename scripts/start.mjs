import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { startGateway } from "./gateway.mjs";

function loadRootEnv() {
  const rootEnv = path.resolve(process.cwd(), ".env");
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

loadRootEnv();

if (process.env.NODE_ENV === "production" && process.env.DEMO_MODE === "true") {
  console.error("FATAL: Refusing to start with DEMO_MODE=true when NODE_ENV=production.");
  process.exit(1);
}

const webProc = spawn(
  "corepack",
  ["pnpm", "--filter", "@skym/web", "exec", "next", "start", "-H", "127.0.0.1", "-p", "3002"],
  { stdio: "inherit", shell: true }
);

const adminProc = spawn(
  "corepack",
  ["pnpm", "--filter", "@skym/admin", "exec", "next", "start", "-H", "127.0.0.1", "-p", "3001"],
  { stdio: "inherit", shell: true }
);

const children = [webProc, adminProc];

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
      console.error(`Upstream app exited with code ${code}`);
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

const [webReady, adminReady] = await Promise.all([
  waitForUrl("http://127.0.0.1:3002/"),
  waitForUrl("http://127.0.0.1:3001/admin/login"),
]);

if (!webReady || !adminReady) {
  console.error("Timed out waiting for web/admin production servers.");
  shutdown();
}

await startGateway();
console.log("\nOpen http://localhost:3000\n");
