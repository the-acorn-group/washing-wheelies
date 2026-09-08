import { defineConfig } from "drizzle-kit";

// Migrations are generated with `npm run db:generate` and applied with
// `npm run db:migrate` (drizzle-kit), which also runs first in `npm run build`
// so a Vercel deploy always ships against a migrated database.
export default defineConfig({
  dialect: "postgresql",
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
