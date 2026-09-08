import "server-only";

import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

// Neon Postgres over HTTP, in every environment: production uses the real
// database, local dev points DATABASE_URL (in .env.local) at a Neon dev
// branch. Migrations are applied by drizzle-kit, `npm run db:migrate`, which
// also runs first in `npm run build` so a Vercel deploy is always migrated.
//
// Without DATABASE_URL, getDb() resolves to null and callers treat
// persistence as disabled: CRM writes become silent no-ops so the email
// flows never break, and the admin shows setup instructions instead of data.

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

export { schema };

let dbPromise: Promise<Db | null> | undefined;

export function dbConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function getDb(): Promise<Db | null> {
  dbPromise ??= createDb().catch((err) => {
    dbPromise = undefined;
    throw err;
  });
  return dbPromise;
}

async function createDb(): Promise<Db | null> {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.warn("[db] DATABASE_URL not set, persistence disabled");
    return null;
  }
  const { drizzle } = await import("drizzle-orm/neon-http");
  return drizzle(url, { schema });
}
