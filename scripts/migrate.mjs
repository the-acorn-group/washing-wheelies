// Apply drizzle migrations to the real database (Neon) at build time.
// Runs as part of `pnpm build`; a missing DATABASE_URL is not an error so
// local builds and first deploys (before the database is connected) still
// work — the app treats persistence as disabled in that case.
import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";

// Plain Node doesn't read env files the way Next does — load them here,
// .env.local first so it wins (already-set variables take precedence).
for (const file of [".env.local", ".env"]) {
  if (existsSync(file)) loadEnvFile(file);
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.log("[migrate] DATABASE_URL not set — skipping migrations");
  process.exit(0);
}

const db = drizzle(url);
await migrate(db, { migrationsFolder: "./drizzle" });
console.log("[migrate] migrations applied");
