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
| `BETTER_AUTH_URL` | only if the origin can't be inferred |

Resend needs `washingwheelies.co.uk` verified as a sending domain in its
dashboard, which is where the SPF and DKIM records come from. Until it is,
sends fail, and the failure is logged and swallowed: forms still submit and
still record to the database.

The two scheduled jobs (abandoned-booking recovery, bin-day adapter health
check) come from the `crons` block in `vercel.json` and need no extra setup
beyond `CRON_SECRET`.

## Migrating the data off D1

The site ran on Astro + Cloudflare D1 in between, so the live customer records,
bookings and admin accounts are in D1, not in the old Neon database. D1 holds
everything the old Neon database had (it was imported at that migration) plus
everything booked since, so treat it as the only source of truth and import
into an **empty** Postgres database. Importing on top of surviving Neon rows
would duplicate customers by email and collide on `customers.id`.

```bash
# 1. Create the tables in the new (empty) database.
npm run db:migrate

# 2. Read every row out of the remote D1 and write reviewable SQL.
#    Uses the wrangler login you already deploy with; nothing is written to
#    Postgres at this stage.
npm run db:import

# 3. Read d1-export.sql, then apply it.
psql "$DATABASE_URL" -f d1-export.sql
```

`scripts/d1-to-neon.mjs` converts the types the two engines disagree on: D1
stored timestamps as unix seconds and booleans as 0/1, so those become
`timestamptz` and `boolean` on the way in. It ends by moving the `serial`
sequences past the ids it inserted explicitly, without which the next booking
would fail on a duplicate primary key. The whole file is one transaction, so a
failure rolls back rather than leaving a half-imported CRM.

Worth knowing:

- **Passwords survive.** Better Auth hashes come across as-is, so admins keep
  their existing logins. Sessions come across too, so nobody is signed out.
- **In-flight bookings survive.** `booking_drafts` is included, so resume links
  already sitting in someone's inbox still work.
- The export contains real customer records and is gitignored. Don't commit it.

## Analytics

Page analytics are [Seline](https://seline.com), loaded from the root layout.
Vercel's own Web Analytics can be switched on from the dashboard alongside it
if that's ever wanted, but nothing in the code depends on it.
