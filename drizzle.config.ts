import { defineConfig } from "drizzle-kit";

// Migrations are generated with `pnpm db:generate` and applied to the real
// database at build time by scripts/migrate.mjs (Vercel) — local dev applies
// them lazily to the embedded PGlite database instead.
export default defineConfig({
  dialect: "postgresql",
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
