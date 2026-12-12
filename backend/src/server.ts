import { buildApp } from "./app.js";
import { getEnv } from "./config/env.js";

async function start() {
  const env = getEnv();
  const app = await buildApp();

  await app.listen({
    host: env.host,
    port: env.port,
  });

  console.log(`SKYM backend listening at http://${env.host}:${env.port}`);
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
