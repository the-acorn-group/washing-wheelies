#!/usr/bin/env node
// One-shot data migration: this site's CRM -> Washing Wheelies in Packed Day.
//
// The admin moved to Packed Day, which started life as this site's admin, so
// its per-business database is the same shape less the bin-specific columns.
// This copies every customer, timeline entry, visit, task, tag and message
// thread across, in one transaction on the Packed Day side.
//
//   npm run db:export-to-packed-day                # do it
//   npm run db:export-to-packed-day -- --dry-run   # rehearse it, commit nothing
//   npm run db:export-to-packed-day -- --replace   # empty the target first
//
// --replace is for copying again at cutover: it empties the target's CRM
// tables in the same transaction as the copy, so a failure leaves them as
// they were. Anything written in Packed Day since the last copy goes with it,
// so it is only for when that is test data.
//
// Two connections, read from the environment or .env.local:
//
//   DATABASE_URL             this site's database, the source. Only read.
//   PACKED_DAY_DATABASE_URL  the Washing Wheelies database in Packed Day (its
//                            TENANT_<SLUG>_DATABASE_URL), migrated and empty.
//                            The target.
//
// Accounts don't come across: they live in Packed Day's control plane, which
// this deliberately never connects to. So who a visit or task was assigned to
// and which account sent a message are left blank. At the move nothing was
// assigned, and a message keeps its author's name, stored beside the id.
//
// Ids are kept, so every customer, thread token and reference is the same on
// both sides and the /reply/<token> redirect in next.config.ts lands on the
// right conversation. That is why the target has to be empty.
//
// What changes on the way, because Packed Day speaks for every trade:
//   plan "monthly"          -> "recurring", every 28 days after the last visit
//   bins_* counts           -> the free-text service line, "2 general, 1 food"
//   total_per_clean         -> visit_value
//   collection_day          -> a line on the access notes
//   draft_url, abandoned_reminder_at -> dropped: drafts stay on this site
//
// Writing uses node-postgres for the transaction, which Neon serves on the
// pooled connection string, like scripts before it.

import { join } from "node:path";
import pg from "pg";

// Date-only columns (jobs.scheduled_for, tasks.due_on) as the "YYYY-MM-DD"
// they are. node-postgres otherwise makes a Date at local midnight, which
// writes back as the day before anywhere east of UTC.
pg.types.setTypeParser(pg.types.builtins.DATE, (value) => value);

const args = new Set(process.argv.slice(2));
const DRY_RUN = args.has("--dry-run");
const REPLACE = args.has("--replace");

// Parents before the rows that reference them. Each is the target's table.
const TARGET_TABLES = ["customers", "activities", "jobs", "tasks", "tags", "customer_tags", "messages"];

// `serial` ids inserted explicitly leave the sequence at its start, so the
// first new customer in Packed Day would collide; these get a setval after.
const SEQUENCES = ["customers", "activities", "jobs", "tasks", "tags", "messages"];

// Postgres caps a statement at 65535 bound parameters; stay well under it.
const MAX_PARAMS_PER_INSERT = 20000;

function loadEnv() {
  for (const file of [".env.local", ".env"]) {
    try {
      process.loadEnvFile(join(process.cwd(), file));
    } catch {
      // Missing or unreadable, try the next one.
    }
  }
}

function binsSummary(row) {
  return [
    row.bins_general && `${row.bins_general} general`,
    row.bins_recycling && `${row.bins_recycling} recycling`,
    row.bins_garden && `${row.bins_garden} garden`,
    row.bins_food && `${row.bins_food} food`,
  ]
    .filter(Boolean)
    .join(", ");
}

/** Insert rows, chunked under the bound-parameter cap. */
async function insertRows(client, table, rows) {
  if (rows.length === 0) return;
  const columns = Object.keys(rows[0]);
  const columnList = columns.map((c) => `"${c}"`).join(", ");
  const perChunk = Math.max(1, Math.floor(MAX_PARAMS_PER_INSERT / columns.length));

  for (let start = 0; start < rows.length; start += perChunk) {
    const chunk = rows.slice(start, start + perChunk);
    const values = [];
    const tuples = chunk.map((row, i) => {
      const placeholders = columns.map((column, j) => {
        values.push(row[column] ?? null);
        return `$${i * columns.length + j + 1}`;
      });
      return `(${placeholders.join(", ")})`;
    });
    await client.query(`INSERT INTO "${table}" (${columnList}) VALUES ${tuples.join(", ")}`, values);
  }
}

async function main() {
  loadEnv();
  const sourceUrl = process.env.DATABASE_URL;
  const targetUrl = process.env.PACKED_DAY_DATABASE_URL;
  if (!sourceUrl || !targetUrl) {
    console.error(
      "Set DATABASE_URL (this site) and PACKED_DAY_DATABASE_URL (the Washing Wheelies\n" +
        "database in Packed Day), in .env.local or inline.",
    );
    process.exit(1);
  }
  if (sourceUrl === targetUrl) {
    console.error("DATABASE_URL and PACKED_DAY_DATABASE_URL are the same database.");
    process.exit(1);
  }

  const source = new pg.Client({ connectionString: sourceUrl });
  const target = new pg.Client({ connectionString: targetUrl });
  await source.connect();
  await target.connect();

  try {
    // A database Packed Day hasn't migrated has no service column; one that
    // already has customers would collide on every id.
    const { rows: shape } = await target.query(
      `SELECT 1 FROM information_schema.columns WHERE table_name = 'customers' AND column_name = 'service'`,
    );
    if (shape.length === 0) {
      throw new Error("The target has no customers.service column: is it a migrated Packed Day database?");
    }
    const populated = [];
    for (const table of TARGET_TABLES) {
      const { rows } = await target.query(`SELECT count(*)::int AS n FROM "${table}"`);
      if (rows[0].n > 0) populated.push(`${table} (${rows[0].n})`);
    }
    if (populated.length > 0 && REPLACE) {
      console.log(`  replacing: ${populated.join(", ")}\n`);
    } else if (populated.length > 0) {
      throw new Error(
        `The target is not empty: ${populated.join(", ")}.\n` +
          "Ids are kept so thread tokens and links still match, which needs an empty database.\n" +
          "--replace empties it first, if what is there can go.",
      );
    }

    const read = async (sql) => (await source.query(sql)).rows;

    const customers = (await read(`SELECT * FROM customers ORDER BY id`)).map((row) => ({
      id: row.id,
      ref: row.ref,
      kind: row.kind,
      name: row.name,
      business_name: row.business_name,
      email: row.email,
      phone: row.phone,
      address: row.address,
      postcode: row.postcode,
      service: binsSummary(row),
      visit_value: row.total_per_clean,
      visit_interval_days: 28,
      repeat: "days",
      plan: row.plan === "monthly" ? "recurring" : "one-off",
      status: row.status,
      access_notes: [row.access_notes, row.collection_day && `Collection day: ${row.collection_day}`]
        .filter(Boolean)
        .join("\n"),
      thread_token: row.thread_token,
      created_at: row.created_at,
      updated_at: row.updated_at,
    }));

    const activities = await read(
      `SELECT id, customer_id, type, summary, detail, created_at FROM activities ORDER BY id`,
    );

    const jobs = (await read(`SELECT * FROM jobs ORDER BY id`)).map((row) => ({
      id: row.id,
      customer_id: row.customer_id,
      scheduled_for: row.scheduled_for,
      starts_at: null,
      status: row.status,
      price: row.price,
      paid: row.paid,
      paid_at: row.paid_at,
      assigned_user_id: null,
      notes: row.notes,
      completed_at: row.completed_at,
      created_at: row.created_at,
      updated_at: row.updated_at,
    }));

    const tasks = (await read(`SELECT * FROM tasks ORDER BY id`)).map((row) => ({
      id: row.id,
      title: row.title,
      detail: row.detail,
      due_on: row.due_on,
      customer_id: row.customer_id,
      assigned_user_id: null,
      done_at: row.done_at,
      created_at: row.created_at,
      updated_at: row.updated_at,
    }));

    const tags = await read(`SELECT id, name, color, created_at FROM tags ORDER BY id`);
    const customerTags = await read(`SELECT customer_id, tag_id, created_at FROM customer_tags`);

    const messages = (await read(`SELECT * FROM messages ORDER BY id`)).map((row) => ({
      id: row.id,
      customer_id: row.customer_id,
      direction: row.direction,
      body: row.body,
      author_name: row.author_name,
      author_user_id: null,
      channel: row.channel,
      external_id: row.external_id,
      read_at: row.read_at,
      created_at: row.created_at,
    }));

    const plan = [
      ["customers", customers],
      ["activities", activities],
      ["jobs", jobs],
      ["tasks", tasks],
      ["tags", tags],
      ["customer_tags", customerTags],
      ["messages", messages],
    ];

    await target.query("BEGIN");
    if (REPLACE) {
      // Every table the copy writes, and anything hanging off them, in one
      // statement so the foreign keys don't care about order.
      await target.query(`TRUNCATE ${TARGET_TABLES.map((t) => `"${t}"`).join(", ")} CASCADE`);
    }
    for (const [table, rows] of plan) {
      await insertRows(target, table, rows);
      console.log(`  ${table.padEnd(14)} ${rows.length}`);
    }
    for (const table of SEQUENCES) {
      await target.query(
        `SELECT setval(pg_get_serial_sequence('"${table}"', 'id'), COALESCE((SELECT max(id) FROM "${table}"), 0) + 1, false)`,
      );
    }

    if (DRY_RUN) {
      await target.query("ROLLBACK");
      console.log("\nDry run: every row went in and was rolled back. Nothing was changed.");
    } else {
      await target.query("COMMIT");
      console.log("\nDone. Check the customers in Packed Day before retiring this site's CRM tables.");
    }
  } catch (err) {
    await target.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    await source.end();
    await target.end();
  }
}

main().catch((err) => {
  console.error(`\n${err.message}`);
  process.exit(1);
});
