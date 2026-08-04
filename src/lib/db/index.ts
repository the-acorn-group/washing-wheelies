import { env } from "cloudflare:workers";
import { drizzle, type DrizzleD1Database } from "drizzle-orm/d1";
import * as schema from "./schema";

// Cloudflare D1, bound as `DB` in wrangler.jsonc. Local dev and `wrangler dev`
// use the local SQLite file under .wrangler; production uses the real D1
// database. Migrations live in drizzle/ and are applied with
// `npm run db:migrate:local` / `npm run db:migrate`.
//
// Without the binding, getDb() returns null and callers treat persistence as
// disabled: CRM writes become silent no-ops so the email flows never break,
// and the admin shows setup instructions instead of data.
//
// Unlike the old Neon setup this is synchronous — the binding is already on
// the isolate, so there's no connection to open. Existing `await getDb()`
// call sites still work unchanged.

export type Db = DrizzleD1Database<typeof schema>;

export { schema };

let db: Db | undefined;

export function dbConfigured(): boolean {
  return Boolean(env.DB);
}

export function getDb(): Db | null {
  if (!env.DB) {
    console.warn("[db] D1 binding DB not available, persistence disabled");
    return null;
  }
  db ??= drizzle(env.DB, { schema });
  return db;
}
