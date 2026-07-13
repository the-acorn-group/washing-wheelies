import { defineConfig } from "drizzle-kit";

// Migrations are generated with `pnpm db:generate` and applied with
// `pnpm db:migrate` (drizzle-kit), which also runs first in `pnpm build`.
export default defineConfig({
  dialect: "postgresql",
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
