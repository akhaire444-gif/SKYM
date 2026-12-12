export function buildLoggerConfig() {
  const isTest = process.env.NODE_ENV === "test" || Boolean(process.env.VITEST);
  if (isTest) return false;
  return {
    level: process.env.LOG_LEVEL || (process.env.NODE_ENV === "production" ? "info" : "warn"),
  };
}
