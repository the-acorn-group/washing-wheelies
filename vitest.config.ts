/// <reference types="vitest/config" />
import { fileURLToPath } from "node:url";
import { getViteConfig } from "astro/config";

/*
  Astro's own Vite setup, so `@/` imports resolve as they do in the build.
  The project config is left out (`configFile: false`): the Cloudflare
  adapter's Vite plugin cannot run under Vitest, and nothing tested here
  needs it.
*/
export default getViteConfig(
  {
    resolve: {
      alias: [
        { find: /^@\/tests\//, replacement: fileURLToPath(new URL("./tests/", import.meta.url)) },
        { find: /^@\//, replacement: fileURLToPath(new URL("./src/", import.meta.url)) },
      ],
    },
    test: {
      include: ["src/**/*.test.ts"],
      exclude: ["node_modules", "dist", ".astro", ".claude", "e2e"],
      restoreMocks: true,
      unstubEnvs: true,
    },
  },
  { configFile: false },
);
