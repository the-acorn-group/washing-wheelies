# Washing Wheelies

Marketing and lead-capture site for Washing Wheelies, built with Next.js App Router.

## What this app does

- Residential booking funnel (`/book` → `/book/bins` → `/book/details`)
- Commercial quote capture (`/commercial`)
- Contact form (`/contact`)
- Coverage and local landing pages (`/areas`, `/areas/[town]`)
- Transactional email notifications via Resend
- Inbound email forwarding webhook via Resend Inbound
- Optional lead/event persistence to Postgres and optional CRM webhook fan-out

## Tech stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- Resend (outbound + inbound email)
- Optional Postgres (`pg`) for submissions and funnel event storage
- Vitest for unit tests

## Local setup

1. Install dependencies

```bash
pnpm install
```

2. Copy env template

```bash
cp .env.example .env.local
```

3. Start dev server

```bash
pnpm dev
```

4. Open http://localhost:3000

## Environment variables

### Email delivery

- `RESEND_API_KEY` — transactional email API key

### Inbound forwarding

- `RESEND_INBOUND_API_KEY` — Resend full-access key for inbound read/download
- `RESEND_WEBHOOK_SECRET` — webhook secret for signature verification
- `INBOUND_FORWARD_TO` — email address to forward inbound messages to

### Lead persistence / CRM sync (optional)

- `LEADS_DATABASE_URL` (or `DATABASE_URL`) — Postgres connection string
- `LEADS_DATABASE_SSL` — optional (`true`/`false`) SSL override for DB connections
- `CRM_WEBHOOK_URL` — optional webhook endpoint to receive mirrored lead/event payloads

## Scripts

- `pnpm dev` — run local development server
- `pnpm lint` — run ESLint
- `pnpm build` — production build
- `pnpm start` — start production server
- `pnpm test` — run unit tests once
- `pnpm test:watch` — run unit tests in watch mode
- `pnpm email` — React Email preview server on port 3001

## Form hardening implemented

Lead-capture actions include:

- server-side field validation
- honeypot bot field (`website`)
- per-IP in-memory rate limiting

> Note: rate limiting is in-memory and resets per process restart. For distributed deployments, move this to a shared store (e.g., Redis).

## Analytics funnel tracking

Tracked events now include:

- `booking_postcode_checked`
- `booking_bins_viewed`
- `booking_details_viewed`
- `booking_submitted`
- `waitlist_joined`
- `contact_page_viewed`
- `contact_submitted`
- `commercial_page_viewed`
- `commercial_enquiry_submitted`

Client events post to `POST /api/track`; server-side conversion events are logged directly.

## Data model (auto-created in Postgres)

- `lead_submissions` — stores validated lead payloads (booking/contact/commercial/waitlist)
- `funnel_events` — stores funnel and conversion tracking events

Both tables are created lazily at first write.

## CI

GitHub Actions workflow: `.github/workflows/ci.yml`

Runs on push/PR:

- `pnpm lint`
- `pnpm build`

## Deployment runbook (high level)

1. Configure environment variables in your host (Vercel or equivalent).
2. Ensure `LEADS_DATABASE_URL` points to production Postgres if persistence is required.
3. Configure Resend domains + API keys.
4. Configure Resend inbound webhook to `/api/inbound` with `RESEND_WEBHOOK_SECRET`.
5. Validate booking/contact/commercial submissions in production after deploy.

## Repository structure (key paths)

- `app/` — Next.js routes, pages, API handlers
- `app/api/inbound/route.ts` — inbound email forwarder
- `app/api/track/route.ts` — analytics/funnel ingest endpoint
- `lib/email.tsx` — outbound transactional email calls
- `lib/postcode.ts` — postcode coverage logic
- `lib/submissions.ts` — server-side validation + spam checks
- `lib/rate-limit.ts` — in-memory limiter
- `lib/lead-store.ts` — Postgres + CRM webhook persistence
- `emails/` — React Email templates

