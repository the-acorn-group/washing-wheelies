# Washing Wheelies

Marketing site, booking flow and admin CRM for a doorstep wheelie-bin cleaning
business in Berkshire, Hampshire and Surrey.

Next.js 16 (App Router) on Vercel, with Neon Postgres for storage and Resend
for transactional email. See [AGENTS.md](AGENTS.md) for the architecture and
the gotchas worth knowing before you change anything.

## First-time setup

```bash
npm install

# 1. Create a Postgres database at neon.com and copy its pooled connection
#    string (a dev branch is ideal for local work).
cp .env.example .env.local

# 2. Fill in at least DATABASE_URL and BETTER_AUTH_SECRET, then create the
#    tables.
npm run db:migrate
```

For the admin to work locally, `.env.local` needs at least:

```
DATABASE_URL=postgres://…
BETTER_AUTH_SECRET=<openssl rand -base64 32>
```

`BETTER_AUTH_URL` is only needed when the deployment can't infer its own
origin; locally Better Auth takes it from the request.

## Running it

```bash
npm run dev     # next dev
npm run build   # drizzle-kit migrate, then next build
npm run start   # serve the production build
npm run check   # tsc --noEmit
npm run lint    # eslint
npm run email   # react-email preview server on :3001
```

The first visit to `/admin/login` creates the owner account. After that, team
members are added from `/admin/team`.

Everything degrades rather than breaking when a service isn't configured:
without `DATABASE_URL` nothing is persisted and the admin shows setup notes,
without `RESEND_API_KEY` sends are logged no-ops, and without the VAPID pair
push is skipped. The forms still submit either way.

## Deploying

Push to the connected branch, or `npx vercel --prod`. `npm run build` runs
`drizzle-kit migrate` first, so a deploy always ships against a migrated
database.

Set these in the Vercel project's environment variables:

| Variable | Needed for |
| --- | --- |
| `DATABASE_URL` | Neon Postgres, the CRM and booking drafts |
| `RESEND_API_KEY` | transactional email |
| `BETTER_AUTH_SECRET` | admin sessions (required in production) |
| `CRON_SECRET` | gating the `/api/cron/*` routes |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | web push to the admin PWA |
| `RESEND_INBOUND_ADDRESS` | customers replying by email (see below) |
| `RESEND_WEBHOOK_SECRET` | verifying Resend's inbound webhook |
| `BETTER_AUTH_URL` | only if the origin can't be inferred |

Resend needs `washingwheelies.co.uk` verified as a sending domain in its
dashboard, which is where the SPF and DKIM records come from. Until it is,
sends fail, and the failure is logged and swallowed: forms still submit and
still record to the database.

The two scheduled jobs (abandoned-booking recovery, bin-day adapter health
check) come from the `crons` block in `vercel.json` and need no extra setup
beyond `CRON_SECRET`.

### Letting customers reply by email

The admin can message a customer from their page in `/admin` with no extra
setup: the email carries a tokenised link to `/reply/<token>`, and anything
they write there lands back in the thread. That path works on `RESEND_API_KEY`
alone.

Replying straight from their mail client needs Resend to receive mail, which is
a one-off:

1. In the Resend dashboard, enable receiving on a domain and add the `MX`
   record it gives you. A subdomain (`reply.washingwheelies.co.uk`) keeps
   inbound mail away from whatever handles `hello@`.
2. Set `RESEND_INBOUND_ADDRESS` to the address it should arrive at, e.g.
   `reply@reply.washingwheelies.co.uk`. Each thread gets its own plus-tagged
   variant (`reply+<token>@…`) as the message's `Reply-To`, which is how a
   reply finds its conversation.
3. Add a webhook for the `email.received` event pointing at
   `https://www.washingwheelies.co.uk/api/inbound/email`, and set
   `RESEND_WEBHOOK_SECRET` to its signing secret.

Without those two variables the endpoint refuses every request and the reply
link carries the conversation on its own, so a half-finished setup is never a
silently broken one.

## Migrating the data off D1

The site ran on Astro + Cloudflare D1 in between, so the live customer records,
bookings and admin accounts are in D1, not in the old Neon database. D1 holds
everything the old Neon database had (it was imported at that migration) plus
everything booked since, so treat it as the only source of truth and import
into an **empty** Postgres database.

```bash
npm run db:migrate                  # create the tables
npm run db:import -- --dry-run      # rehearse: read D1, check the target, write nothing
npm run db:import                   # do it
```

`scripts/d1-to-neon.mjs` reads D1 through the wrangler login you already deploy
with (no API token to mint) and writes straight into `DATABASE_URL`. It refuses
to run against a database that already has rows, because importing on top of
survivors would duplicate customers by email and collide on `customers.id`.
`--force` overrides that if you know better.

It converts the types the two engines disagree on: D1 stored timestamps as unix
seconds and booleans as 0/1, so those become `timestamptz` and `boolean` on the
way in. Values are bound as query parameters, so nothing is escaped by hand. It
finishes by moving the `serial` sequences past the ids it inserted explicitly,
without which the next booking would fail on a duplicate primary key. The whole
import is one transaction, so a failure rolls back rather than leaving a
half-imported CRM.

Worth knowing:

- **Passwords survive.** Better Auth hashes come across as-is, so admins keep
  their existing logins. Sessions come across too, so nobody is signed out.
- **In-flight bookings survive.** `booking_drafts` is included, so resume links
  already sitting in someone's inbox still work.
- **Order the cutover.** Anything booked between the import and the DNS switch
  lands in D1 and won't come across. Either import after traffic is on Vercel,
  or import once to rehearse and again at cutover.
- **If you need to start over,** drop the `drizzle` schema as well as `public`.
  Its migration journal lives there, and leaving it behind makes `db:migrate`
  believe it has already run, so it creates nothing:

  ```bash
  psql "$DATABASE_URL" -c 'DROP SCHEMA IF EXISTS public CASCADE;
    DROP SCHEMA IF EXISTS drizzle CASCADE; CREATE SCHEMA public;'
  npm run db:migrate
  ```

## Analytics

Page analytics are [Seline](https://seline.com), loaded from the root layout.
Vercel's own Web Analytics can be switched on from the dashboard alongside it
if that's ever wanted, but nothing in the code depends on it.
