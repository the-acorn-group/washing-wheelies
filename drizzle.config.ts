import { defineConfig } from "drizzle-kit";

// D1 is SQLite. Migrations are generated with `npm run db:generate` and applied
// by Wrangler (`npm run db:migrate:local` / `npm run db:migrate`), which reads
// the .sql files straight out of ./migrations. drizzle-kit itself never
// connects to the database.
//
// The directory is named `migrations` on purpose: that's Wrangler's default,
// so wrangler.jsonc needs no `migrations_dir` key. Setting one caused a
// long-running fight — the Cloudflare adapter rewrites that path on every
// build to be relative to dist/server/, while the wrangler CLI resolves it
// relative to the repo root, so whichever value was in the file broke the
// other. No key, no conflict.
export default defineConfig({
  dialect: "sqlite",
  schema: "./src/lib/db/schema.ts",
  out: "./migrations",
});
