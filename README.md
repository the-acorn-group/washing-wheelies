# Washing Wheelies

Marketing site and booking flow for a doorstep wheelie-bin cleaning business
in Berkshire, Hampshire and Surrey. The CRM behind it (customers, the round,
the inbox) is [Packed Day](https://packed.day), which every form posts to.

Next.js 16 (App Router) on Vercel, with Neon Postgres for booking drafts and
Resend for transactional email. See [AGENTS.md](AGENTS.md) for the architecture and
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
Without it every submission is emailed to the owner instead.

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
`RESEND_API_KEY` sends are logged no-ops, and without `DATABASE_URL` the
booking flow can't hold a draft. The contact and commercial forms submit
either way.

## Deploying

Push to the connected branch, or `npx vercel --prod`. `npm run build` runs
`drizzle-kit migrate` first, so a deploy always ships against a migrated
database.

Set these in the Vercel project's environment variables:

| Variable | Needed for |
| --- | --- |
| `DATABASE_URL` | Neon Postgres, booking drafts |
| `RESEND_API_KEY` | transactional email |
| `PACKED_DAY_API_KEY` | sending bookings and enquiries to Packed Day |
| `PACKED_DAY_SLUG` | redirecting old reply links (defaults to `washing-wheelies`) |
| `CRON_SECRET` | gating the `/api/cron/*` routes |
| `SENTRY_AUTH_TOKEN` | uploading source maps to Sentry at build time |

Resend needs `washingwheelies.co.uk` verified as a sending domain in its
dashboard, which is where the SPF and DKIM records come from. Until it is,
sends fail, and the failure is logged and swallowed: forms still submit.

The two scheduled jobs (abandoned-booking recovery, bin-day adapter health
check) come from the `crons` block in `vercel.json` and need no extra setup
beyond `CRON_SECRET`.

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
| `Booking Started` | `plan` | `startBooking` |
| `Quote Emailed` | `plan`, `value` | `emailQuote` |
| `Booking Submitted` | `plan`, `bins`, `value` | `submitBooking` |
| `Waitlist Joined` | | `joinWaitlist` |
| `Contact Sent` | `subject` | `submitContact` |
| `Commercial Enquiry Sent` | `frequency` | commercial `submitEnquiry` |
| `Phone Clicked` / `Email Clicked` | `page` | `ContactLinkTracking` (client) |

`value` is the price per clean in pounds. No event carries a name, email,
phone number or address. Custom events need a Pro or Enterprise plan, and
`track()` is a logged no-op in local dev.
