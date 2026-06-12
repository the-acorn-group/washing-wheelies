# Working in this repo

This is an [Astro](https://astro.build) site (Astro 6). It was migrated from
Next.js — ignore any lingering Next.js assumptions and follow Astro conventions.

Astro moves fast and APIs change between majors. Before writing non-trivial
code, check the current docs at https://docs.astro.build rather than relying on
memory. Heed deprecation notices.

## Architecture

- **Rendering:** `output: "static"` (most pages are prerendered to HTML for
  performance). Routes that need request-time data opt in with
  `export const prerender = false;`. The Vercel adapter turns those into
  serverless functions.
- **On-demand routes:** the whole `/book` flow (postcode lookup + query params),
  the form handlers (`contact/sent`, `commercial/sent`), and `api/inbound`.
- **Zero client JS by default.** Interactivity (mobile menu, cookie banner,
  reveal-on-scroll, bin stepper, form pending state) is plain Astro
  `<script>` — no framework runtime ships to the browser.
- **Forms** use native POST → handler redirect (PRG), so they work without JS.
- **Emails** use `react-email` + Resend, rendered server-side only. There is no
  `@astrojs/react` integration — the `.tsx` templates' JSX is compiled by
  Vite/esbuild via tsconfig (`jsx: react-jsx`); no page hydrates React.
- **Fonts:** Manrope is self-hosted via Astro's Fonts API (`astro.config.mts`);
  `@fontsource/manrope` remains only as the `.woff` source for the OG image.
- **Path alias:** `@/*` → `src/*`.

## Commands

- `pnpm dev` — dev server
- `pnpm build` — production build
- `pnpm preview` — preview the built site
- `pnpm email` — react-email preview server
