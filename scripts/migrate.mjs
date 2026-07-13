// Apply drizzle migrations to the real database (Neon) at build time.
// Runs as part of `pnpm build`; a missing DATABASE_URL is not an error so
// local builds and first deploys (before the database is connected) still
// work — the app treats persistence as disabled in that case.
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";

const url = process.env.DATABASE_URL;
if (!url) {
  console.log("[migrate] DATABASE_URL not set — skipping migrations");
  process.exit(0);
}

const db = drizzle(url);
await migrate(db, { migrationsFolder: "./drizzle" });
console.log("[migrate] migrations applied");
