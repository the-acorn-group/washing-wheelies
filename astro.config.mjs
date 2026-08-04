// @ts-check
import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";

// Marketing pages stay static (Astro's default); the booking flow, the admin
// and the API routes opt in to on-demand rendering with `prerender = false`.
export default defineConfig({
  site: "https://www.washingwheelies.co.uk",
  adapter: cloudflare({
    // Every <Image> lives on a prerendered page, so images are optimised at
    // build time and served as plain static assets — no runtime image service
    // and no Cloudflare Images billing.
    imageService: { build: "compile", runtime: "passthrough" },
  }),
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
  },
});
