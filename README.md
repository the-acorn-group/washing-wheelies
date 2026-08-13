# Washing Wheelies

Marketing site, booking flow and admin CRM for a doorstep wheelie-bin cleaning
business in Berkshire, Hampshire and Surrey.

Astro 7 on Cloudflare Workers, with Cloudflare D1 for storage. See
[AGENTS.md](AGENTS.md) for the architecture and the gotchas worth knowing
before you change anything.

## First-time setup

```bash
npm install

# 1. Create the database and paste the printed id into wrangler.jsonc
npx wrangler d1 create washing-wheelies

# 2. Create the tables locally
npm run db:migrate:local

# 3. Local config
cp .env.example .env          # PUBLIC_ build-time vars
touch .dev.vars               # Worker secrets, see .env.example for the list
```

For the admin to work locally, `.dev.vars` needs at least:

```
BETTER_AUTH_SECRET=<openssl rand -base64 32>
BETTER_AUTH_URL=http://localhost:8788
```

`BETTER_AUTH_URL` must match the origin you browse, or sign-in fails with
`INVALID_ORIGIN`.

## Running it

```bash
npm run dev       # Astro dev server, fast iteration
npm run preview   # build + wrangler dev, the real Workers runtime and local D1
```

Use `npm run preview` (port 8788) when touching anything that depends on the
Cloudflare runtime: D1, the cron handler, web push, or auth.

The first visit to `/admin/login` creates the owner account. After that,
team members are added from `/admin/team`.

## Deploying

```bash
npm run db:migrate   # apply migrations to the remote D1
npm run deploy       # build + wrangler deploy
```

Use `npm run deploy`, not bare `wrangler deploy`. The build produces the
bundled worker plus the `.wrangler/deploy/config.json` that points wrangler at
it; without a prior build, wrangler tries to bundle `src/worker.ts` itself and
fails on Astro's virtual modules (`Could not resolve "virtual:astro:app"`).

Secrets can only be set once the Worker exists, so the very first deploy comes
before them, it'll run with email, push and the cron guard disabled, which is
harmless. Then set them and deploy again:

```bash
npx wrangler secret put BETTER_AUTH_SECRET
npx wrangler secret put CRON_SECRET
npx wrangler secret put VAPID_PRIVATE_KEY
npm run deploy
```

Email has no secret any more. It goes through Cloudflare Email Service via the
`send_email` binding in `wrangler.jsonc`, so the one-off setup is in the
dashboard instead: onboard `washingwheelies.co.uk` under Email Service, which
adds the SPF, DKIM and DMARC records plus the MX records that catch bounces.
The domain has to be on Cloudflare DNS for that. Until it's onboarded, sends
fail with `E_SENDER_NOT_VERIFIED`, which is logged and swallowed, forms still
submit and still record to D1.

`PUBLIC_VAPID_PUBLIC_KEY` is a build-time var, not a secret, it goes in `.env`
(or the build environment), because the browser needs it to subscribe to push.

The two scheduled jobs (abandoned-booking recovery, bin-day adapter health
check) run from the `triggers.crons` entries in `wrangler.jsonc` and need no
extra setup.

## Migrating data from the old Neon database

The site previously ran on Next.js with Neon Postgres. To bring that data over:

```bash
DATABASE_URL='postgres://…' npm run db:import
# review neon-export.sql, then:
npx wrangler d1 execute washing-wheelies --remote --file=neon-export.sql
```

The export contains real customer records and is gitignored, don't commit it.

## Analytics

The Vercel Analytics component was dropped with the platform move. Cloudflare
Web Analytics can be switched on from the dashboard for the Worker's domain
with no code change.
