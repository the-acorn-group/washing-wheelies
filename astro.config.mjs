// @ts-check
import { defineConfig } from "astro/config";
import vercel from "@astrojs/vercel";
import tailwindcss from "@tailwindcss/vite";

// https://astro.build/config
export default defineConfig({
  site: "https://www.washingwheelies.co.uk",
  // Most pages are prerendered to static HTML for the best performance.
  // Routes that need request-time data opt in with `export const prerender = false`.
  output: "static",
  adapter: vercel({
    webAnalytics: { enabled: true },
  }),
  // No React integration: the react-email `.tsx` templates are server-only and
  // their JSX is transformed by Vite/esbuild via tsconfig (jsx: react-jsx).
  // Nothing hydrates on the client, so no framework runtime ships to the browser.
  vite: {
    plugins: [tailwindcss()],
  },
});
