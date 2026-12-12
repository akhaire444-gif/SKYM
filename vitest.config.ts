import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts"],
  },
  resolve: {
    alias: {
      "@skym/catalogue": path.resolve(__dirname, "./packages/catalogue/src/index.ts"),
      "@skym/db": path.resolve(__dirname, "./packages/db/src/index.ts"),
      "@skym/pdf": path.resolve(__dirname, "./packages/pdf/src/index.ts"),
    },
  },
});
