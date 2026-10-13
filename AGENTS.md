# This is NOT the Next.js you know

Next 16 moved fast, and the App Router's APIs, conventions and file structure
may all differ from your training data. Check the installed package
(`node_modules/next`) or the current docs before writing code, and heed
deprecation notices. Several that already bite:

- **`middleware.ts` is `proxy.ts`.** The file is `proxy.ts` at the repo root
  and the exported function is `proxy`, not `middleware`.
- **`experimental.viewTransition` is gone.** As of 16.3 view transitions are
  native instead — `import { ViewTransition } from "react"` works with no
  configuration and `<Link transitionTypes={[...]}>` tags a navigation for it.
  This site doesn't use either.
- **`cookies()`, `headers()`, `params` and `searchParams` are all async.**
  Await them.
- **Zod 4** replaced `z.string().email()` with `z.email()`.

# Working in this repo

Next.js App Router site on Vercel: the marketing pages, the booking page that
draws Packed Day's booking form, and the forms.
The CRM -- customers, the round, the inbox, tasks, tags -- is
[Packed Day](https://packed.day), which started life as this repo's admin
and now lives in its own repo; everything a visitor submits is posted to its
API.

Marketing pages are statically rendered server components with no client JS
beyond a few small leaf interactions (mobile menu, reveal-on-scroll,
before/after slider, bin stepper, contact-link tracking), which are
`"use client"` components, not islands of a framework.

Forms are server actions (`app/**/actions.ts`) with Zod validation. Each one
either `redirect()`s on success, which preserves POST/Redirect/GET, or returns
a `FormState` that the calling form renders as field-level and form-level
errors via `useActionState`.

## Architecture

- **Rendering:** static by default; the booking pages are dynamic because
  they read the query (and `/book` reads Packed Day for each visit).
  Town pages are prerendered with `generateStaticParams`.
- **Emails:** `react-email` + Resend via `lib/email.tsx`, keyed by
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
  link names, so renaming one there means changing `app/book/page.tsx`.
  `postcode` fills the form's own postcode question, and a `plan=monthly`
  for somewhere the round doesn't run is dropped by the form. The councils
  the round runs in are the "Regular round" area in Packed Day; keep
  `MONTHLY_DISTRICTS` in step with it for the marketing copy.
  The package is installed from `vendor/packedday-booking-*.tgz` until it is
  on npm; a change to the form itself comes as a new version of it.
  `NEXT_PUBLIC_PACKED_DAY_URL` points it at a local Packed Day (the e2e mock).
  The booking pages wear the site's own header and footer, as every other
  page does (there is no booking layout), with the trust ticks and the phone
  line in `Reassurance` above the footer, and each sets `robots` noindex in
  its own metadata.
- **Packed Day API:** `lib/packed-day.ts` is the only file that posts to it:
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
  `drizzle/` and applied by `npm run db:migrate`, which also runs first in
  `npm run build`. The CRM tables from before Packed Day are still defined in
  `lib/db/schema.ts` and still in the database, unused, until
  `npm run db:export-to-packed-day` has copied them and the copy is checked;
  dropping them is a deliberate later migration, never a side effect of one.
- **Plans:** the every-4-weeks round only runs in the councils listed in
  `MONTHLY_DISTRICTS` (`lib/site.ts`); everywhere else we cover is one-off
  cleans only. Which plans a booking is offered is Packed Day's to decide,
  from its "Regular round" area; `MONTHLY_DISTRICTS` is what the marketing
  pages say. `lib/postcode.ts` (`checkCoverage()`) no longer decides any
  booking. The
  prices in `site.pricing` are what the marketing pages show; what a booking
  is charged is the `bins` question's pricing in Packed Day, so keep the two
  in step.
- **Old booking links:** the wizard's step paths (`/book/bins`, `/when`,
  `/details`, `/done`, `/resume`, `/expired`) redirect permanently to `/book`
  in `next.config.ts`, keeping the query.
- **Old admin links:** `next.config.ts` redirects `/reply/<token>` to the same
  thread on Packed Day (`PACKED_DAY_SLUG`, since ids and thread tokens were
  kept by the export) and `/admin` to Packed Day's admin.
- **Path alias:** `@/*` → `./*`.

## Gotchas

- **Only actions and route handlers may write cookies.** `cookies().set()`
  throws during a page render.
- **Don't name an email template prop `ref`.** `ref` is reserved on React
  components, and the React Compiler lint treats every access on such an object
  as a ref read. The customer-facing reference is `reference` in
  `emails/*` and mapped from `input.ref` in `lib/email.tsx`.
- **Email links must carry `target="_blank"`.** Webmail clients render message
  HTML in a sandboxed iframe. A link without a target navigates *inside* that
  frame, so the site loads framed with no `allow-forms`, and every form
  silently refuses to submit. The site also sends `frame-ancestors 'none'`
  (see `next.config.ts`) so being framed fails loudly rather than half-working.
- **Retired `/areas` pages are redirects in `next.config.ts`, not pages.** Towns
  that dropped out of `site.towns` no longer get built, so without those rules
  their old URLs 404 on the inbound links they still hold.
- **`server-only` is load-bearing.** `lib/{db,email,packed-day}`
  import it so an accidental client import fails the build instead of leaking
  credentials into the bundle.

## Commands

- `npm run dev`, Next dev server
- `npm run build`, apply migrations then build for production
- `npm run start`, serve the production build
- `npm run check`, `tsc --noEmit`
- `npm run lint`, eslint
- `npm run email`, react-email preview server
- `npm run db:generate`, regenerate drizzle migrations after schema changes
- `npm run db:migrate`, apply migrations
- `npm run db:export-to-packed-day`, one-shot copy of the old CRM tables into
  the Washing Wheelies database in Packed Day (see the README); `-- --dry-run`
  rehearses it, and it refuses a non-empty target

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
