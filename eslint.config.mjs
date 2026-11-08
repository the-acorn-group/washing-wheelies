import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import astro from "eslint-plugin-astro";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig(
  {
    ignores: [
      ".claude/",
      "playwright-report/",
      "test-results/",
      "dist/",
      ".astro/",
      ".wrangler/",
      "node_modules/",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  {
    files: ["*.{js,mjs,ts}", "scripts/**", "e2e/**/*.mjs"],
    languageOptions: { globals: globals.node },
  },
);
