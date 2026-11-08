# Working in this repo

Astro 7 site on Cloudflare Workers: the marketing pages, the booking page that
draws Packed Day's booking form, and the forms.
The CRM -- customers, the round, the inbox, tasks, tags -- is
[Packed Day](https://packed.day), which started life as this repo's admin
and now lives in its own repo; everything a visitor submits is posted to its
API.

Marketing pages are prerendered `.astro` pages with no framework in the
browser. The few interactions (mobile menu, reveal-on-scroll, before/after
slider, submit-button pending state, contact-link tracking) are vanilla-TS
`<script>`s in their components. The only React in the browser is Packed
Day's booking form on `/book` (`client:load`); the emails are React too, but
rendered to strings on the server.

Forms are plain HTML forms that post back to their own page, which runs on
the Worker (`export const prerender = false`) and hands the FormData to its
action in `src/actions/*` (Zod validation). An action returns either
`{ redirect }`, which the page answers with a 303 (POST/Redirect/GET), or a
`FormState` that the page renders as field-level and form-level errors, with
what was typed put back. They work without JavaScript.

## Architecture

- **Rendering:** `output: "static"`: prerendered by default, served from
  Workers static assets. On the Worker: `/contact`, `/commercial` (their
  forms post back), `/contact/sent`, `/commercial/sent`, `/book/waitlist`
  (they read the query), `/book` (reads Packed Day for each visit) and the
  redirect endpoints. Town pages are prerendered with `getStaticPaths`.
  Pages build as `areas.html` (`build.format: "file"`) and are served as
  `/areas`.
- **Config and secrets:** read from `process.env` *per call*, never at import.
  On Workers `nodejs_compat` fills `process.env` from the Worker's vars
  (`wrangler.jsonc`) and secrets (`wrangler secret put`); locally from
  `.dev.vars`. `PUBLIC_*` values are build-time only.
- **Emails:** `react-email` + Resend via `src/lib/email.tsx`, keyed by
  `RESEND_API_KEY`; the sending domain is verified in the Resend dashboard
  (which is where SPF/DKIM come from). Templates are rendered to HTML *and*
  plain text locally (`render()`) before handing over strings, because sending
  both parts helps deliverability and Resend's own renderer only produces the
  HTML half. The local `send()` normalises transport failures and Resend's
  `{ error }` into one `{ messageId, error }` result. Keep it that way: a
  failed notification must never take down the form action that triggered
  it. Without the key every send is a logged no-op, so the forms still work.
  Customer acknowledgements for contact and commercial enquiries always go
  from here (Packed Day doesn't send one); every internal alert only goes
  when Packed Day did *not* take the submission, since when it does, it
  alerts the business itself.
- **Booking:** one page. `/book` draws Washing Wheelies' booking form from
  Packed Day in the page with `@packedday/booking`, and makes no postcode
  check of its own: the form asks the postcode first, turns away anyone
  outside the areas set in Packed Day (Settings → Where you work) and offers
  the regular round only in its area there, so the site and the form can
  never disagree. Every postcode box on the site links to `/book?postcode=…`,
  which fills that first question; `/book/start`, where the form used to be,
  redirects there keeping `postcode` and `plan`. The form is drawn with `loadBookingPage()` on the server,
  `<PackedBooking>` in the HTML, booking from the browser straight to Packed
  Day's `/api/book/<slug>`, which needs no key. The bins, prices, the
  when-to-come questions, hours and wording are all edited in Packed Day
  (Settings → Booking page), not here; the page hands over `plan`, `bins`
  (one general and one recycling to start) and `postcode` by the questions'
  link names, so renaming one there means changing `src/pages/book/index.astro`.
  `postcode` fills the form's own postcode question, and a `plan=monthly`
  for somewhere the round doesn't run is dropped by the form. The councils
  the round runs in are the "Regular round" area in Packed Day; keep
  `MONTHLY_DISTRICTS` in step with it for the marketing copy.
  The package is installed from `vendor/packedday-booking-*.tgz` until it is
  on npm; a change to the form itself comes as a new version of it.
  The `PACKED_DAY_URL` Worker var points it at a local Packed Day (the e2e mock).
  The booking pages wear the site's own header and footer, as every other
  page does (there is no booking layout), with the trust ticks and the phone
  line in `Reassurance` above the footer, and each sets `robots` noindex in
  its own `<Base noindex>`.
- **Packed Day API:** `src/lib/packed-day.ts` is the only file that posts to it:
  `POST /api/v1/enquiries`, keyed by `PACKED_DAY_API_KEY` (a `pdk_` key made
  on Packed Day's API keys page). Contact messages,
  commercial enquiries and waitlist signups are enquiries, with the site's
  extra details as `fields` on the timeline. Every call resolves to
  `{ ok }` rather than throwing, and an action that gets `ok: false` (no key,
  a refusal, an outage) emails the owner instead, so nothing submitted ends
  up only in a log. The key can only submit, never read, and Packed Day only
  fills blanks on a customer it already has.
- **Database:** Neon Postgres over HTTP via Drizzle, `DATABASE_URL`. Nothing
  reads it at runtime any more: the booking wizard's `booking_drafts` table
  is still defined and still in the database, unused, like the old CRM
  tables below, and goes in the same deliberate later migration. Migrations are generated by `npm run db:generate` into
  `drizzle/` and applied by `npm run db:migrate`, by hand: the build doesn't
  touch the database. The CRM tables from before Packed Day are still defined in
  `src/lib/db/schema.ts` and still in the database, unused, until
  `npm run db:export-to-packed-day` has copied them and the copy is checked;
  dropping them is a deliberate later migration, never a side effect of one.
- **Plans:** the every-4-weeks round only runs in the councils listed in
  `MONTHLY_DISTRICTS` (`src/lib/site.ts`); everywhere else we cover is one-off
  cleans only. Which plans a booking is offered is Packed Day's to decide,
  from its "Regular round" area; `MONTHLY_DISTRICTS` is what the marketing
  pages say. `src/lib/postcode.ts` (`checkCoverage()`) no longer decides any
  booking. The
  prices in `site.pricing` are what the marketing pages show; what a booking
  is charged is the `bins` question's pricing in Packed Day, so keep the two
  in step.
- **Redirects:** retired `/areas/<town>` pages are 308s in `astro.config.mjs`
  (`redirects`). The old booking wizard's steps (`src/pages/book/[step].ts`)
  308 to `/book` keeping the query, `/book/start` 307s there keeping
  `postcode` and `plan`, `/reply/<token>` 308s to the same thread on Packed
  Day (`PACKED_DAY_SLUG`) and `/admin/*` 307s to Packed Day's admin.
- **Security headers:** `src/middleware.ts` sets them on the Worker's
  responses and `public/_headers` on the static ones. Change both together.
- **Monitoring and analytics:** Sentry in the browser (`@sentry/astro`) and
  around the Worker (`src/worker.ts`, `@sentry/cloudflare`), production builds
  only. Cloudflare Web Analytics page views when `PUBLIC_CF_BEACON_TOKEN` is
  set at build; custom events go to Zaraz (`src/lib/track.ts`).
- **Path alias:** `@/*` → `./src/*`.

## Gotchas

- **Deploy with `dist/server/wrangler.json`**, the config the build writes,
  not the root `wrangler.jsonc`.
- **Prerendering runs in Node, not workerd** (`prerenderEnvironment: "node"`).
  The share image is drawn with satori + `@resvg/resvg-js`, which is native.
  Nothing native may end up in the Worker.
- **A `<script>` inside an expression is not bundled.** Astro only processes
  top-level `<script>`s; one inside `{cond && ...}` is emitted as-is, imports
  and all. Mark the page with a data attribute and read it from a top-level
  script instead (see `data-track-view` in `Base.astro`).
- **Don't name an email template prop `ref`.** `ref` is reserved on React
  components. The customer-facing reference is `reference` in
  `src/emails/*` and mapped from `input.ref` in `src/lib/email.tsx`.
- **Email links must carry `target="_blank"`.** Webmail clients render message
  HTML in a sandboxed iframe. A link without a target navigates *inside* that
  frame, so the site loads framed with no `allow-forms`, and every form
  silently refuses to submit. The site also sends `frame-ancestors 'none'`
  so being framed fails loudly rather than half-working.
- **Server code stays out of the browser by where it's imported.**
  `src/lib/{email,packed-day}` and `src/actions/*` are only imported from page
  frontmatter and endpoints; never import them from a `<script>`.
- **Astro refuses cross-site form posts** (`security.checkOrigin`), so a
  hand-rolled `curl -X POST` needs a matching `Origin` header.
- **vitest uses `getViteConfig(..., { configFile: false })`**: the Cloudflare
  adapter's Vite plugin cannot run under Vitest.

## Commands

- `npm run dev`, astro dev (in the Workers runtime; secrets from `.dev.vars`)
- `npm run build`, build the static files and the Worker
- `npm run preview`, wrangler dev on the build
- `npm run deploy`, build and `wrangler deploy`
- `npm run check`, `astro check`
- `npm run lint`, eslint
- `npm test`, vitest
- `npm run test:e2e`, Playwright against the built Worker and a mock Packed Day
- `npm run email`, react-email preview server
- `npm run db:generate`, regenerate drizzle migrations after schema changes
- `npm run db:migrate`, apply migrations
- `npm run db:export-to-packed-day`, one-shot copy of the old CRM tables into
  the Washing Wheelies database in Packed Day (see the README); `-- --dry-run`
  rehearses it, and it refuses a non-empty target
