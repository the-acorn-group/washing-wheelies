# Washing Wheelies

Marketing site and booking for a doorstep wheelie-bin cleaning business
in Berkshire, Hampshire and Surrey. The CRM behind it (customers, the round,
the inbox) is [Packed Day](https://packed.day), which every form posts to,
and the booking form itself is Packed Day's, drawn in the page.

Next.js 16 (App Router) on Vercel, with Resend for transactional email. See [AGENTS.md](AGENTS.md) for the architecture and
the gotchas worth knowing before you change anything.

## First-time setup

```bash
npm install

# 1. Create a Postgres database at neon.com and copy its pooled connection
#    string (a dev branch is ideal for local work).
cp .env.example .env.local

# 2. Fill in DATABASE_URL, then create the tables.
npm run db:migrate
```

To send submissions to Packed Day locally, add `PACKED_DAY_API_KEY` too (a
test business's key, or point `PACKED_DAY_API_URL` at a local Packed Day).
Without it every submission is emailed to the owner instead. The booking form
reads from www.packed.day unless `NEXT_PUBLIC_PACKED_DAY_URL` points it at a
local Packed Day.

## Running it

```bash
npm run dev     # next dev
npm run build   # drizzle-kit migrate, then next build
npm run start   # serve the production build
npm run check   # tsc --noEmit
npm run lint    # eslint
npm run email   # react-email preview server on :3001
```

Everything degrades rather than breaking when a service isn't configured:
without `PACKED_DAY_API_KEY` submissions are emailed to the owner, without
`RESEND_API_KEY` sends are logged no-ops, and when Packed Day can't be
reached the booking page asks people to ring instead. The contact and
commercial forms submit either way.

## Deploying

Push to the connected branch, or `npx vercel --prod`. `npm run build` runs
`drizzle-kit migrate` first, so a deploy always ships against a migrated
database.

Set these in the Vercel project's environment variables:

| Variable | Needed for |
| --- | --- |
| `DATABASE_URL` | Neon Postgres, the migrations `npm run build` applies (nothing reads it at runtime any more) |
| `RESEND_API_KEY` | transactional email |
| `PACKED_DAY_API_KEY` | sending enquiries and waitlist signups to Packed Day |
| `PACKED_DAY_SLUG` | the booking form and old reply links (defaults to `washing-wheelies`) |
| `NEXT_PUBLIC_PACKED_DAY_URL` | optional: pointing the booking form at a local or preview Packed Day (defaults to `https://www.packed.day`) |
| `SENTRY_AUTH_TOKEN` | uploading source maps to Sentry at build time |

Resend needs `washingwheelies.co.uk` verified as a sending domain in its
dashboard, which is where the SPF and DKIM records come from. Until it is,
sends fail, and the failure is logged and swallowed: forms still submit.

## The booking form

`/book` draws Washing Wheelies' booking page from
[Packed Day](https://www.packed.day) as part of the page, with the
`@packedday/booking` package: the server reads the form from Packed Day for
each visit (`loadBookingPage`) and the browser books through Packed Day's API.
Its bins, prices, questions, hours and wording are edited in Packed Day, under
**Settings → Booking page**, and are live here as soon as they are published
there. A booking goes straight to Packed Day, which puts it on the schedule,
alerts the business and sends the customer a receipt.

The postcode, the plan and a starting count of bins are handed to the form
under the Packed Day questions' link names (`postcode`, `plan` with `monthly`
or `one-off`, and `bins` as `general:1,recycling:1`), which
`app/book/page.tsx` names. Rename one in Packed Day and it has to change
there too. Every postcode box on the site links to `/book?postcode=…`, and
`/book/start`, where the form used to be, redirects to `/book`.

The form asks the postcode first and decides: anyone outside the areas set in
Packed Day (**Settings → Where you work**: "Our patch", the 24 councils we
cover) is told so straight away, and the regular round is only offered in the
"Regular round" area (Runnymede, Elmbridge, Woking and Spelthorne). The site
makes no check of its own, so the two can never disagree; keep
`MONTHLY_DISTRICTS` in step with the round's area for the marketing copy. The package is installed from `vendor/packedday-booking-*.tgz`
until it is published to npm; a change to the form itself (not to what it
says) comes in as a new version of the package.

## Moving the CRM to Packed Day

The admin that used to live at `/admin` is Packed Day now. The cutover, in
order:

1. **Set up the business in Packed Day.** On `/admin/platform` there, add
   Washing Wheelies with the slug `washing-wheelies` (or set
   `PACKED_DAY_SLUG` to whatever it is), switch on the Schedule and Booking
   modules (Booking is what lets the API take bookings), and add the team's
   accounts.
2. **Deploy Packed Day with untimed bookings** (its `feat/untimed-bookings`
   branch) and migrate the new business's database.
3. **Copy the data across** into that empty database, rehearsing first:

   ```bash
   DATABASE_URL='…this site…' \
   PACKED_DAY_DATABASE_URL='…the Washing Wheelies database in Packed Day…' \
     npm run db:export-to-packed-day -- --dry-run
   ```

   then again without `--dry-run`. Ids and thread tokens are kept, so old
   reply links and references still match. It refuses a target that already
   has rows. Monthly customers become recurring every 28 days, bin counts
   become the service line, and the collection day goes on the access notes.
   Accounts aren't linked (it never connects to Packed Day's control plane):
   visit and task assignments come across blank, and messages keep their
   author's name.
   Anything submitted between the copy and the deploy below lands in this
   site's tables, not Packed Day's, so do 3 and 5 close together.
4. **Make an API key** on Packed Day's API keys page for the business, and set
   it as `PACKED_DAY_API_KEY` in this Vercel project.
5. **Deploy this site.** Forms go to Packed Day from then on; `/admin` and
   `/reply/<token>` redirect there.
6. **Move inbound email.** Customers replying to emails the old admin sent
   write to `reply+<token>@` on this site's inbound domain. Set that domain's
   address as the business's inbound address on Packed Day and point the
   Resend `email.received` webhook at Packed Day's `/api/inbound/email`, so
   those replies reach the same threads.
7. **Clean up, later.** Once the data is checked in Packed Day, the old CRM
   tables here can go in a migration of their own, along with the
   `BETTER_AUTH_*`, `VAPID_*`, `RESEND_INBOUND_*` and `RESEND_WEBHOOK_SECRET`
   env vars, which nothing reads any more.

## Analytics

Page views are Vercel Web Analytics (`<Analytics />` in the root layout),
switched on from the project's dashboard. Conversions are custom events, sent
server-side from the form actions with `track()` from
`@vercel/analytics/server` so ad blockers don't hide them:

| Event | Properties | Sent from |
| --- | --- | --- |
| `Waitlist Joined` | | `joinWaitlist` |
| `Contact Sent` | `subject` | `submitContact` |
| `Commercial Enquiry Sent` | `frequency` | commercial `submitEnquiry` |
| `Phone Clicked` / `Email Clicked` | `page` | `ContactLinkTracking` (client) |

Bookings are made in Packed Day's form, so the site no longer sends booking
events of its own; the page views of `/book` stand in for the funnel. No event carries a name, email,
phone number or address. Custom events need a Pro or Enterprise plan, and
`track()` is a logged no-op in local dev.
