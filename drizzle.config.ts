import { defineConfig } from "drizzle-kit";

// Migrations are generated with `npm run db:generate` and applied with
// `npm run db:migrate` (drizzle-kit), which also runs first in `npm run build`.
export default defineConfig({
  dialect: "postgresql",
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
