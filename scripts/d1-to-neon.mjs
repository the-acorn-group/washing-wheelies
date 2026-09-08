#!/usr/bin/env node
// One-shot data migration: Cloudflare D1 -> Neon Postgres.
//
// The site ran on Astro + Cloudflare D1 in between, so the live customer
// records, bookings and admin accounts are in D1. This reads every row out of
// the remote D1 and writes them straight into Postgres.
//
//   npm run db:import                 # do it
//   npm run db:import -- --dry-run    # rehearse it, touching nothing
//   npm run db:import -- --force      # allow a non-empty target (see below)
//
// Reading D1 goes through `wrangler d1 execute --remote`, which reuses the
// wrangler login you already deploy with, so there is no API token to mint.
// Override the database with D1_DATABASE if it isn't the default name below.
//
// Writing uses node-postgres rather than the app's @neondatabase/serverless:
// that driver talks HTTP, one request per statement, with no way to hold a
// transaction open across them. This needs the whole import to be one
// transaction, so it takes a normal Postgres connection, which Neon serves on
// its pooled connection string. Same DATABASE_URL either way.
//
// Type conversion is driven by the schema, not by what comes back at runtime:
// D1 is SQLite, so a timestamp and a bin count are both plain integers on the
// wire and only the column name tells them apart. TIMESTAMP_COLUMNS and
// BOOLEAN_COLUMNS below are the inverse of the mapping the old D1 schema
// documented:
//   integer (unix seconds) -> timestamptz
//   integer 0 / 1          -> boolean
// Values are bound as query parameters, so nothing is escaped by hand.

import { execFileSync } from "node:child_process";
import { join } from "node:path";
import pg from "pg";

const DATABASE = process.env.D1_DATABASE || "washing-wheelies";
const READ_PAGE_SIZE = 500;
// Postgres caps a statement at 65535 bound parameters; stay well under it.
const MAX_PARAMS_PER_INSERT = 20000;

const args = new Set(process.argv.slice(2));
const DRY_RUN = args.has("--dry-run");
const FORCE = args.has("--force");

// Insert order matters: parents before the rows that reference them.
const TABLES = [
  { name: "user", orderBy: '"created_at", "id"' },
  { name: "account", orderBy: '"created_at", "id"' },
  { name: "session", orderBy: '"created_at", "id"' },
  { name: "verification", orderBy: '"created_at", "id"' },
  { name: "customers", orderBy: '"id"' },
  { name: "activities", orderBy: '"id"' },
  { name: "push_subscriptions", orderBy: '"id"' },
  { name: "booking_drafts", orderBy: '"created_at", "token"' },
];

// Columns D1 stored as unix seconds and Postgres stores as timestamptz.
const TIMESTAMP_COLUMNS = new Set([
  "created_at",
  "updated_at",
  "expires_at",
  "abandoned_reminder_at",
  "ban_expires",
  "access_token_expires_at",
  "refresh_token_expires_at",
]);

// Columns D1 stored as 0/1 and Postgres stores as boolean.
const BOOLEAN_COLUMNS = new Set(["email_verified", "banned"]);

// Postgres `serial` columns. Inserting explicit ids leaves the sequence at its
// start, so the next booking would collide on the primary key; these get a
// setval once the rows are in.
const SEQUENCES = [
  { table: "customers", column: "id" },
  { table: "activities", column: "id" },
  { table: "push_subscriptions", column: "id" },
];

/**
 * DATABASE_URL holds a live production password, so it is never hard-coded
 * here, this file is tracked in git. Put it in .env.local (gitignored), or
 * pass it inline: DATABASE_URL='…' npm run db:import
 */
function readDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  for (const file of [".env.local", ".env"]) {
    try {
      process.loadEnvFile(join(process.cwd(), file));
    } catch {
      // Missing or unreadable, try the next one.
    }
    if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  }
  return null;
}

function convert(column, value) {
  if (value === null || value === undefined) return null;
  if (TIMESTAMP_COLUMNS.has(column)) {
    const seconds = Number(value);
    return Number.isFinite(seconds) ? new Date(seconds * 1000) : null;
  }
  if (BOOLEAN_COLUMNS.has(column)) return Boolean(value);
  return value;
}

/** Run one read-only statement against the remote D1 database. */
function d1Query(sql) {
  let stdout;
  try {
    stdout = execFileSync(
      "npx",
      ["--yes", "wrangler@4", "d1", "execute", DATABASE, "--remote", "--json", "--command", sql],
      { encoding: "utf8", maxBuffer: 256 * 1024 * 1024, stdio: ["ignore", "pipe", "inherit"] },
    );
  } catch (err) {
    throw new Error(`wrangler failed for: ${sql}\n${err.message}`);
  }
  // wrangler prints a banner before the JSON on some versions, so start at the
  // first bracket rather than parsing the whole stream.
  const start = stdout.indexOf("[");
  if (start === -1) throw new Error(`No JSON in wrangler output for: ${sql}`);
  return JSON.parse(stdout.slice(start))[0]?.results ?? [];
}

/** Read a whole table, paged, so a large export can't blow a response limit. */
function readTable(name, orderBy) {
  const rows = [];
  for (let offset = 0; ; offset += READ_PAGE_SIZE) {
    const page = d1Query(
      `SELECT * FROM "${name}" ORDER BY ${orderBy} LIMIT ${READ_PAGE_SIZE} OFFSET ${offset}`,
    );
    rows.push(...page);
    if (page.length < READ_PAGE_SIZE) return rows;
  }
}

/**
 * Refuse to import on top of existing rows. D1 holds everything the old Neon
 * database had plus everything booked since, so it is the only source of
 * truth; importing on top of survivors would duplicate customers by email and
 * collide on customers.id.
 */
async function assertEmpty(client) {
  const populated = [];
  for (const { name } of TABLES) {
    const { rows } = await client.query(`SELECT count(*)::int AS n FROM "${name}"`);
    if (rows[0].n > 0) populated.push(`${name} (${rows[0].n})`);
  }
  if (populated.length === 0) return;

  const detail = populated.join(", ");
  if (FORCE) {
    console.warn(`\n  ! --force: importing on top of existing rows in ${detail}`);
    return;
  }
  throw new Error(
    `The target database is not empty: ${detail}.\n\n` +
      "D1 is the only source of truth here, so import into an empty database.\n" +
      "Point DATABASE_URL at a fresh Neon branch and `npm run db:migrate`, or\n" +
      "reset this one (note the drizzle schema: leave its migration journal\n" +
      "behind and db:migrate believes it has already run, creating nothing):\n" +
      "  psql \"$DATABASE_URL\" -c 'DROP SCHEMA IF EXISTS public CASCADE;" +
      " DROP SCHEMA IF EXISTS drizzle CASCADE; CREATE SCHEMA public;'\n" +
      "  npm run db:migrate\n\n" +
      "Re-run with --force only if you are certain the rows won't collide.",
  );
}

/** Insert one table's rows, chunked to stay under the bound-parameter cap. */
async function insertRows(client, table, rows) {
  const columns = Object.keys(rows[0]);
  const columnList = columns.map((c) => `"${c}"`).join(", ");
  const perChunk = Math.max(1, Math.floor(MAX_PARAMS_PER_INSERT / columns.length));

  for (let start = 0; start < rows.length; start += perChunk) {
    const chunk = rows.slice(start, start + perChunk);
    const values = [];
    const tuples = chunk.map((row, i) => {
      const placeholders = columns.map((column, j) => {
        values.push(convert(column, row[column]));
        return `$${i * columns.length + j + 1}`;
      });
      return `(${placeholders.join(", ")})`;
    });
    await client.query(
      `INSERT INTO "${table}" (${columnList}) VALUES ${tuples.join(", ")}`,
      values,
    );
  }
}

async function main() {
  const url = readDatabaseUrl();
  if (!url) {
    console.error(
      "DATABASE_URL is not set. Add it to .env.local, or run:\n" +
        "  DATABASE_URL='postgresql://…' npm run db:import",
    );
    process.exit(1);
  }

  console.log(`Reading Cloudflare D1 "${DATABASE}"…`);
  const tables = [];
  let total = 0;
  for (const { name, orderBy } of TABLES) {
    const rows = readTable(name, orderBy);
    console.log(`  ${name}: ${rows.length} row(s)`);
    total += rows.length;
    tables.push({ name, rows });
  }

  const client = new pg.Client({ connectionString: url });
  await client.connect();

  try {
    await assertEmpty(client);

    if (DRY_RUN) {
      console.log(`\nDry run: ${total} row(s) would be imported. Nothing was written.`);
      return;
    }

    // One transaction: a failure rolls the whole thing back rather than
    // leaving a half-imported CRM.
    console.log("\nImporting…");
    await client.query("BEGIN");

    for (const { name, rows } of tables) {
      if (rows.length === 0) continue;
      await insertRows(client, name, rows);
      console.log(`  ${name}: ${rows.length} row(s) inserted`);
    }

    // Move each serial past the ids we just inserted explicitly.
    for (const { table, column } of SEQUENCES) {
      await client.query(
        `SELECT setval(pg_get_serial_sequence($1, $2),
                       COALESCE((SELECT MAX("${column}") FROM "${table}"), 0) + 1, false)`,
        [`"${table}"`, column],
      );
    }

    await client.query("COMMIT");
    console.log(`\nImported ${total} row(s).`);
  } catch (err) {
    if (!DRY_RUN) await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(`\n${err.message}`);
  process.exit(1);
});
