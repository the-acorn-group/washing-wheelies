import { defineConfig } from "drizzle-kit";

// Migrations are generated with `npm run db:generate` and applied with
// `npm run db:migrate` (drizzle-kit), by hand: nothing reads the database at
// runtime, so the build leaves it alone.
//
// drizzle-kit is its own CLI, not Next, so nothing has loaded .env.local by the
// time this runs: without this, DATABASE_URL is empty locally however carefully
// the file is filled in. Where the file doesn't exist and DATABASE_URL is already in
// process.env, the failure is ignored.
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
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
