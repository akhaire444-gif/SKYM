import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    ignores: [".next/**", "out/**", "node_modules/**", "playwright-report/**", "test-results/**"],
  },
  {
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "**/backend/**",
                "@skym/backend*",
                "@skym/db*",
                "@skym/pdf*",
                "@skym/catalogue*",
                "@prisma/client*",
                "prisma",
                "bcryptjs",
                "next-auth*",
                "**/frontend/web/**",
                "@skym/web*",
              ],
              message:
                "Frontend admin must only communicate with the backend via @skym/api-client and must never import backend, Prisma, or web UI modules.",
            },
          ],
        },
      ],
    },
  },
];

export default eslintConfig;
