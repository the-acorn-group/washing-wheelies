import { defineConfig } from "drizzle-kit";

// Migrations are generated with `npm run db:generate` and applied with
// `npm run db:migrate` (drizzle-kit), which also runs first in `npm run build`
// so a Vercel deploy always ships against a migrated database.
//
// drizzle-kit is its own CLI, not Next, so nothing has loaded .env.local by the
// time this runs: without this, DATABASE_URL is empty locally however carefully
// the file is filled in. On Vercel the file doesn't exist and the project's env
// vars are already in process.env, hence the ignored failure.
for (const file of [".env.local", ".env"]) {
  if (process.env.DATABASE_URL) break;
  try {
    process.loadEnvFile(file);
  } catch {
    // Missing or unreadable, try the next one.
  }
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
