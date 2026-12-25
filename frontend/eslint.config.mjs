import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // API payloads are dynamic JSON; TypeScript strict mode remains enabled via tsc --noEmit.
      "@typescript-eslint/no-explicit-any": "off",
      // Client components intentionally load data / hydrate on mount via effects.
      "react-hooks/set-state-in-effect": "off",
      // External product images are rendered by URL (no Next.js image optimizer domain allowlist).
      "@next/next/no-img-element": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
