# Washing Wheelies

Marketing site and booking flow for Washing Wheelies, a doorstep wheelie-bin
cleaning service across Berkshire, Hampshire and Surrey. Built with
[Astro](https://astro.build) and Tailwind CSS, deployed on Vercel.

## Getting started

```bash
pnpm install
pnpm dev
```

Open [http://localhost:4321](http://localhost:4321).

## Scripts

| Command        | Description                                    |
| -------------- | ---------------------------------------------- |
| `pnpm dev`     | Start the dev server                           |
| `pnpm build`   | Build the production site to `dist/`           |
| `pnpm preview` | Preview the production build locally           |
| `pnpm email`   | Run the react-email preview server (port 3001) |

## How it works

Most pages are prerendered to static HTML for performance. Routes that need
request-time data — the `/book` flow, the contact/commercial form handlers, and
the `/api/inbound` email webhook — opt into on-demand rendering with
`export const prerender = false` and run as serverless functions via the Vercel
adapter.

Interactive UI (mobile menu, cookie banner, reveal-on-scroll, bin stepper, form
pending states) is implemented with small vanilla `<script>` blocks, so no
framework runtime ships to the browser. Forms submit with a native POST and
redirect to a confirmation page, so they work even without JavaScript.

Transactional emails are sent through [Resend](https://resend.com) using
[react-email](https://react.email) templates in `src/emails`. There is no
`@astrojs/react` integration — the templates are server-only and their JSX is
compiled by Vite via the tsconfig, so React never reaches the client.

The Manrope webfont is self-hosted through Astro's
[Fonts API](https://docs.astro.build/en/guides/fonts/) (configured in
`astro.config.mts`). The `@fontsource/manrope` package is only used as the
`.woff` source for the satori-generated Open Graph image.

## Environment variables

See `.env.example`. Email features are disabled (logged, not sent) when the
relevant keys are absent, so the site runs fine locally without them.

## Project layout

```
src/
  assets/      # build-optimised images (hero) + wordmark SVG
  components/  # Astro UI components + script islands
  emails/      # react-email templates (server-rendered)
  layouts/     # page shells (Base, Booking, Legal)
  lib/         # site data, postcode lookup, email senders, structured data
  pages/       # routes, SEO endpoints, API route
  styles/      # global CSS + Tailwind entrypoint
public/        # static assets served as-is (logos, favicon)
```
