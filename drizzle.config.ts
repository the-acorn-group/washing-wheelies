import { defineConfig } from "drizzle-kit";

// D1 is SQLite. Migrations are generated with `npm run db:generate` and applied
// by Wrangler (`npm run db:migrate:local` / `npm run db:migrate`), which reads
// the .sql files straight out of ./drizzle — see `migrations_dir` in
// wrangler.jsonc. drizzle-kit itself never connects to the database.
export default defineConfig({
  dialect: "sqlite",
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
});
