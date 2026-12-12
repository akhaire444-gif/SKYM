import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    ignores: ["dist/**", "node_modules/**", "prisma/**", "openapi.json"],
  },
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/frontend/**", "@skym/web*", "@skym/admin*", "@skym/api-client*", "@skym/shared-types*"],
              message: "Backend must never import from frontend/ or shared frontend packages.",
            },
          ],
        },
      ],
    },
  }
);
