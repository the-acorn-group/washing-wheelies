// One-off: copy CRM data from the old Turso (libSQL) database into Postgres.
//
//   TURSO_DATABASE_URL=... TURSO_AUTH_TOKEN=... DATABASE_URL=... \
//     node scripts/copy-crm-from-turso.mjs
//
// Only touches the customers and activities tables (run migrations first,
// e.g. via `pnpm build` or `pnpm db:migrate`). Refuses to run if the target
// already has customers, so it can't double-import.
import { createClient } from "@libsql/client";
import { neon } from "@neondatabase/serverless";

const tursoUrl = process.env.TURSO_DATABASE_URL;
const pgUrl = process.env.DATABASE_URL;
if (!tursoUrl || !pgUrl) {
  console.error("Set TURSO_DATABASE_URL (+ TURSO_AUTH_TOKEN) and DATABASE_URL");
  process.exit(1);
}

const turso = createClient({ url: tursoUrl, authToken: process.env.TURSO_AUTH_TOKEN });
const sql = neon(pgUrl);

const [{ n }] = await sql`SELECT count(*)::int AS n FROM customers`;
if (n > 0) {
  console.error(`Target already has ${n} customers — refusing to import twice.`);
  process.exit(1);
}

const customers = (await turso.execute("SELECT * FROM customers ORDER BY id")).rows;
const activities = (await turso.execute("SELECT * FROM activities ORDER BY id")).rows;

for (const c of customers) {
  await sql`
    INSERT INTO customers (
      id, ref, kind, name, business_name, email, phone, address, postcode,
      bins_general, bins_recycling, bins_garden, bins_food, total_per_clean,
      status, collection_day, access_notes, created_at, updated_at
    ) VALUES (
      ${c.id}, ${c.ref}, ${c.kind}, ${c.name}, ${c.business_name}, ${c.email},
      ${c.phone}, ${c.address}, ${c.postcode}, ${c.bins_general},
      ${c.bins_recycling}, ${c.bins_garden}, ${c.bins_food},
      ${c.total_per_clean}, ${c.status}, ${c.collection_day},
      ${c.access_notes}, ${c.created_at}, ${c.updated_at}
    )`;
}

for (const a of activities) {
  await sql`
    INSERT INTO activities (id, customer_id, type, summary, detail, created_at)
    VALUES (${a.id}, ${a.customer_id}, ${a.type}, ${a.summary}, ${a.detail}, ${a.created_at})`;
}

// The rows carried their old ids, so bump the sequences past them.
await sql`SELECT setval(pg_get_serial_sequence('customers', 'id'), (SELECT coalesce(max(id), 1) FROM customers))`;
await sql`SELECT setval(pg_get_serial_sequence('activities', 'id'), (SELECT coalesce(max(id), 1) FROM activities))`;

console.log(`Copied ${customers.length} customers and ${activities.length} activities.`);
