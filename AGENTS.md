<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Working in this repo

Next.js App Router site (Next 16 — note `proxy.ts`, not `middleware.ts`).
Marketing pages are static server components with zero client JS beyond leaf
components (mobile menu, cookie banner, reveal, submit buttons). Forms use
inline `"use server"` actions with PRG redirects.

## Architecture

- **Emails:** `react-email` + Resend via `lib/email.tsx`, server-side only.
- **CRM:** every form submission (booking, commercial enquiry, contact
  message, waitlist) is also persisted via `lib/crm.ts` — one `customers` row
  keyed by email plus an `activities` timeline. Storage is Turso/libSQL
  (`TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN`); dev falls back to a local
  SQLite file at `.data/crm.db`, and if neither is configured writes are
  silent no-ops so the email flows never break. `lib/crm.ts` is `server-only`;
  client components import shared constants/types from `lib/crm-types.ts`.
- **Admin:** the owner manages customers at `/admin` — list with search and
  status-filter tabs plus inline status changes, and a detail page with edit
  form, notes, and history. Mutations are server actions in
  `app/admin/actions.ts` (`useActionState` on the client, `revalidatePath`
  after writes — no full page reloads).
- **Admin auth:** single-owner password (`ADMIN_PASSWORD`) → stateless
  HMAC-signed cookie (`lib/admin-auth.ts`), enforced for all `/admin` routes
  by `proxy.ts` (Node runtime) and re-checked inside every mutating action.
- **Path alias:** `@/*` → repo root.

## Commands

- `pnpm dev` — dev server
- `pnpm build` — production build
- `pnpm email` — react-email preview server
