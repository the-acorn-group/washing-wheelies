// @ts-check
import { defineConfig, fontProviders } from "astro/config";
import cloudflare from "@astrojs/cloudflare";
import react from "@astrojs/react";
import sentry from "@sentry/astro";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  site: "https://www.washingwheelies.co.uk",
  // Next.js served every page without a trailing slash; keep the same URLs.
  trailingSlash: "never",
  build: {
    // areas.html rather than areas/index.html, so Cloudflare serves /areas
    // itself instead of redirecting it to /areas/.
    format: "file",
  },
  // The marketing pages are prerendered. The forms, their confirmation pages,
  // the booking page and the old-link redirects opt out (`prerender = false`)
  // and run on the Worker.
  output: "static",
  adapter: cloudflare({
    // Images are optimised by sharp during the build; the Worker only ever
    // serves the files it produced.
    imageService: "compile",
    // Prerender in Node rather than workerd: the share image is drawn with
    // satori and resvg, and resvg is a native module.
    prerenderEnvironment: "node",
  }),
  // No sessions are used, so no SESSION KV binding is needed.
  session: false,
  redirects: {
    // Towns that dropped out of site.towns when Berkshire coverage shrank to
    // the Bracknell Forest / Wokingham corner. Their pages are no longer
    // built, so without these the old URLs 404 on whatever inbound links and
    // search traffic they still hold.
    "/areas/reading": { status: 308, destination: "/areas" },
    "/areas/newbury": { status: 308, destination: "/areas" },
    "/areas/maidenhead": { status: 308, destination: "/areas" },
    "/areas/windsor": { status: 308, destination: "/areas" },
  },
  fonts: [
    {
      provider: fontProviders.google(),
      name: "Manrope",
      cssVariable: "--font-manrope",
      weights: ["200 800"],
      styles: ["normal"],
      subsets: ["latin"],
      display: "swap",
    },
  ],
  integrations: [
    // Only the booking page uses React: Packed Day's booking form
    // (@packedday/booking) is a React component. The emails are React too,
    // but are rendered to strings on the server by react-email.
    react(),
    // Browser error monitoring, plus source map upload when
    // SENTRY_AUTH_TOKEN is set. The server side is wrapped by hand in
    // src/worker.ts.
    sentry({
      enabled: { client: true, server: false },
      org: "fabrio-oj",
      project: "washing-wheelies",
      authToken: process.env.SENTRY_AUTH_TOKEN,
      silent: !process.env.CI,
      sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN },
      telemetry: false,
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
