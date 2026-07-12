import "server-only";

import { mkdirSync } from "node:fs";
import { createClient, type Client, type InValue } from "@libsql/client";

// Tiny CRM persistence layer.
//
// Production uses Turso (TURSO_DATABASE_URL + TURSO_AUTH_TOKEN). Local dev
// falls back to a SQLite file at .data/crm.db so everything works with zero
// setup. If neither is available (e.g. deployed without Turso configured),
// every write becomes a silent no-op so the email flows keep working, and the
// admin area shows setup instructions instead of data.

export {
  CUSTOMER_STATUSES,
  type ActivityType,
  type CustomerKind,
  type CustomerStatus,
} from "./crm-types";
import {
  CUSTOMER_STATUSES,
  type ActivityType,
  type CustomerKind,
  type CustomerStatus,
} from "./crm-types";

export type Customer = {
  id: number;
  ref: string;
  kind: CustomerKind;
  name: string;
  businessName: string;
  email: string;
  phone: string;
  address: string;
  postcode: string;
  bins: { general: number; recycling: number; garden: number; food: number };
  totalPerClean: number;
  status: CustomerStatus;
  collectionDay: string;
  accessNotes: string;
  createdAt: string;
  updatedAt: string;
};

export type Activity = {
  id: number;
  customerId: number;
  type: ActivityType;
  summary: string;
  detail: string;
  createdAt: string;
};

let client: Client | null | undefined;
let schemaReady: Promise<void> | undefined;

function resolveClient(): Client | null {
  const url = process.env.TURSO_DATABASE_URL;
  if (url) {
    return createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
  }
  if (process.env.NODE_ENV === "development") {
    // libsql won't create intermediate directories for file: URLs.
    mkdirSync(".data", { recursive: true });
    return createClient({ url: "file:.data/crm.db" });
  }
  console.warn("[crm] TURSO_DATABASE_URL not set, CRM persistence disabled");
  return null;
}

export function crmConfigured(): boolean {
  return Boolean(process.env.TURSO_DATABASE_URL) || process.env.NODE_ENV === "development";
}

async function getDb(): Promise<Client | null> {
  if (client === undefined) client = resolveClient();
  if (!client) return null;
  if (!schemaReady) {
    schemaReady = ensureSchema(client).catch((err) => {
      schemaReady = undefined;
      throw err;
    });
  }
  await schemaReady;
  return client;
}

async function ensureSchema(db: Client) {
  await db.executeMultiple(`
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ref TEXT NOT NULL DEFAULT '',
      kind TEXT NOT NULL DEFAULT 'residential',
      name TEXT NOT NULL DEFAULT '',
      business_name TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      postcode TEXT NOT NULL DEFAULT '',
      bins_general INTEGER NOT NULL DEFAULT 0,
      bins_recycling INTEGER NOT NULL DEFAULT 0,
      bins_garden INTEGER NOT NULL DEFAULT 0,
      bins_food INTEGER NOT NULL DEFAULT 0,
      total_per_clean INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'lead',
      collection_day TEXT NOT NULL DEFAULT '',
      access_notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS customers_email_idx ON customers (email);
    CREATE TABLE IF NOT EXISTS activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      type TEXT NOT NULL,
      summary TEXT NOT NULL DEFAULT '',
      detail TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS activities_customer_idx ON activities (customer_id);
  `);
}

function rowToCustomer(row: Record<string, unknown>): Customer {
  const status = String(row.status) as CustomerStatus;
  return {
    id: Number(row.id),
    ref: String(row.ref),
    kind: row.kind === "commercial" ? "commercial" : "residential",
    name: String(row.name),
    businessName: String(row.business_name),
    email: String(row.email),
    phone: String(row.phone),
    address: String(row.address),
    postcode: String(row.postcode),
    bins: {
      general: Number(row.bins_general),
      recycling: Number(row.bins_recycling),
      garden: Number(row.bins_garden),
      food: Number(row.bins_food),
    },
    totalPerClean: Number(row.total_per_clean),
    status: CUSTOMER_STATUSES.includes(status) ? status : "lead",
    collectionDay: String(row.collection_day),
    accessNotes: String(row.access_notes),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function rowToActivity(row: Record<string, unknown>): Activity {
  return {
    id: Number(row.id),
    customerId: Number(row.customer_id),
    type: String(row.type) as ActivityType,
    summary: String(row.summary),
    detail: String(row.detail),
    createdAt: String(row.created_at),
  };
}

async function findByEmail(db: Client, email: string): Promise<Customer | null> {
  if (!email) return null;
  const result = await db.execute({
    sql: "SELECT * FROM customers WHERE lower(email) = lower(?) LIMIT 1",
    args: [email],
  });
  const row = result.rows[0];
  return row ? rowToCustomer(row as Record<string, unknown>) : null;
}

async function insertCustomer(
  db: Client,
  fields: Record<string, InValue>,
): Promise<number> {
  const now = new Date().toISOString();
  const cols: Record<string, InValue> = { ...fields, created_at: now, updated_at: now };
  const names = Object.keys(cols);
  const result = await db.execute({
    sql: `INSERT INTO customers (${names.join(", ")}) VALUES (${names.map(() => "?").join(", ")})`,
    args: names.map((n) => cols[n]),
  });
  return Number(result.lastInsertRowid);
}

async function updateCustomer(
  db: Client,
  id: number,
  fields: Record<string, InValue>,
) {
  const cols: Record<string, InValue> = { ...fields, updated_at: new Date().toISOString() };
  const names = Object.keys(cols);
  await db.execute({
    sql: `UPDATE customers SET ${names.map((n) => `${n} = ?`).join(", ")} WHERE id = ?`,
    args: [...names.map((n) => cols[n]), id],
  });
}

async function addActivity(
  db: Client,
  customerId: number,
  type: ActivityType,
  summary: string,
  detail = "",
) {
  await db.execute({
    sql: "INSERT INTO activities (customer_id, type, summary, detail, created_at) VALUES (?, ?, ?, ?, ?)",
    args: [customerId, type, summary, detail, new Date().toISOString()],
  });
}

// --- Inbound capture (called from the public form handlers) ----------------
// These never throw: losing a CRM record must not break a booking email.

export async function recordBooking(input: {
  ref: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  notes: string;
  postcode: string;
  bins: { general: number; recycling: number; garden: number; food: number };
  totalPerClean: number;
}) {
  try {
    const db = await getDb();
    if (!db) return;

    const fields: Record<string, InValue> = {
      ref: input.ref,
      kind: "residential",
      name: `${input.firstName} ${input.lastName}`.trim(),
      email: input.email,
      phone: input.phone,
      address: input.address,
      postcode: input.postcode,
      bins_general: input.bins.general,
      bins_recycling: input.bins.recycling,
      bins_garden: input.bins.garden,
      bins_food: input.bins.food,
      total_per_clean: input.totalPerClean,
      access_notes: input.notes,
    };

    const existing = await findByEmail(db, input.email);
    let id: number;
    if (existing) {
      // A fresh booking moves leads/waitlist/cancelled to pending, but never
      // downgrades someone who is already active or paused.
      if (!["active", "paused"].includes(existing.status)) {
        fields.status = "pending";
      }
      id = existing.id;
      await updateCustomer(db, id, fields);
    } else {
      fields.status = "pending";
      id = await insertCustomer(db, fields);
    }

    const binSummary = binsToSummary(input.bins);
    await addActivity(
      db,
      id,
      "booking",
      `Booking ${input.ref} · ${binSummary} · £${input.totalPerClean}/clean`,
      input.notes,
    );
  } catch (err) {
    console.error("[crm] failed to record booking", err);
  }
}

export async function recordCommercialEnquiry(input: {
  ref: string;
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  address: string;
  binSummary: string;
  frequency: string;
  notes: string;
}) {
  try {
    const db = await getDb();
    if (!db) return;

    const fields: Record<string, InValue> = {
      ref: input.ref,
      kind: "commercial",
      name: input.contactName,
      business_name: input.businessName,
      email: input.email,
      phone: input.phone,
      address: input.address,
    };

    const existing = await findByEmail(db, input.email);
    let id: number;
    if (existing) {
      id = existing.id;
      await updateCustomer(db, id, fields);
    } else {
      fields.status = "lead";
      id = await insertCustomer(db, fields);
    }

    await addActivity(
      db,
      id,
      "commercial",
      `Commercial enquiry ${input.ref}`,
      [
        input.binSummary && `Bins: ${input.binSummary}`,
        input.frequency && `Frequency: ${input.frequency}`,
        input.notes,
      ]
        .filter(Boolean)
        .join("\n"),
    );
  } catch (err) {
    console.error("[crm] failed to record commercial enquiry", err);
  }
}

export async function recordContactMessage(input: {
  ref: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}) {
  try {
    const db = await getDb();
    if (!db) return;

    const existing = await findByEmail(db, input.email);
    let id: number;
    if (existing) {
      id = existing.id;
      // Fill in anything we didn't have, but never change status here.
      await updateCustomer(db, id, {
        name: existing.name || input.name,
        phone: existing.phone || input.phone,
      });
    } else {
      id = await insertCustomer(db, {
        ref: input.ref,
        name: input.name,
        email: input.email,
        phone: input.phone,
        status: "lead",
      });
    }

    await addActivity(
      db,
      id,
      "contact",
      `Message ${input.ref} · ${input.subject || "General"}`,
      input.message,
    );
  } catch (err) {
    console.error("[crm] failed to record contact message", err);
  }
}

export async function recordWaitlistSignup(email: string, postcode: string) {
  try {
    const db = await getDb();
    if (!db || !email) return;

    const existing = await findByEmail(db, email);
    let id: number;
    if (existing) {
      id = existing.id;
      const fields: Record<string, InValue> = {
        postcode: existing.postcode || postcode,
      };
      if (existing.status === "lead") fields.status = "waitlist";
      await updateCustomer(db, id, fields);
    } else {
      id = await insertCustomer(db, {
        email,
        postcode,
        status: "waitlist",
      });
    }

    await addActivity(db, id, "waitlist", `Joined waitlist · ${postcode || "no postcode"}`);
  } catch (err) {
    console.error("[crm] failed to record waitlist signup", err);
  }
}

// --- Admin queries (these throw on failure so the admin UI surfaces it) ----

export async function listCustomers(options: {
  status?: CustomerStatus | "";
  search?: string;
} = {}): Promise<Customer[]> {
  const db = await getDb();
  if (!db) return [];

  const where: string[] = [];
  const args: InValue[] = [];
  if (options.status) {
    where.push("status = ?");
    args.push(options.status);
  }
  if (options.search) {
    const like = `%${options.search}%`;
    where.push(
      "(name LIKE ? OR business_name LIKE ? OR email LIKE ? OR phone LIKE ? OR postcode LIKE ? OR address LIKE ? OR ref LIKE ?)",
    );
    args.push(like, like, like, like, like, like, like);
  }

  const result = await db.execute({
    sql: `SELECT * FROM customers ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY updated_at DESC LIMIT 500`,
    args,
  });
  return result.rows.map((r) => rowToCustomer(r as Record<string, unknown>));
}

export async function countCustomersByStatus(): Promise<Record<string, number>> {
  const db = await getDb();
  if (!db) return {};
  const result = await db.execute("SELECT status, COUNT(*) AS n FROM customers GROUP BY status");
  const counts: Record<string, number> = {};
  for (const row of result.rows) {
    counts[String(row.status)] = Number(row.n);
  }
  return counts;
}

export async function getCustomer(id: number): Promise<Customer | null> {
  const db = await getDb();
  if (!db || !Number.isInteger(id)) return null;
  const result = await db.execute({
    sql: "SELECT * FROM customers WHERE id = ?",
    args: [id],
  });
  const row = result.rows[0];
  return row ? rowToCustomer(row as Record<string, unknown>) : null;
}

export async function listActivities(customerId: number): Promise<Activity[]> {
  const db = await getDb();
  if (!db) return [];
  const result = await db.execute({
    sql: "SELECT * FROM activities WHERE customer_id = ? ORDER BY created_at DESC, id DESC LIMIT 200",
    args: [customerId],
  });
  return result.rows.map((r) => rowToActivity(r as Record<string, unknown>));
}

export async function updateCustomerDetails(
  id: number,
  input: {
    name: string;
    businessName: string;
    email: string;
    phone: string;
    address: string;
    postcode: string;
    status: CustomerStatus;
    collectionDay: string;
    accessNotes: string;
  },
) {
  const db = await getDb();
  if (!db) return;
  const before = await getCustomer(id);
  await updateCustomer(db, id, {
    name: input.name,
    business_name: input.businessName,
    email: input.email,
    phone: input.phone,
    address: input.address,
    postcode: input.postcode,
    status: input.status,
    collection_day: input.collectionDay,
    access_notes: input.accessNotes,
  });
  if (before && before.status !== input.status) {
    await addActivity(db, id, "update", `Status changed: ${before.status} → ${input.status}`);
  }
}

export async function setCustomerStatus(id: number, status: CustomerStatus) {
  const db = await getDb();
  if (!db) return;
  const before = await getCustomer(id);
  if (!before || before.status === status) return;
  await updateCustomer(db, id, { status });
  await addActivity(db, id, "update", `Status changed: ${before.status} → ${status}`);
}

export async function addCustomerNote(id: number, note: string) {
  const db = await getDb();
  if (!db || !note) return;
  await addActivity(db, id, "note", note);
  await updateCustomer(db, id, {});
}

export function binsToSummary(bins: {
  general: number;
  recycling: number;
  garden: number;
  food: number;
}): string {
  return (
    [
      bins.general && `${bins.general} general`,
      bins.recycling && `${bins.recycling} recycling`,
      bins.garden && `${bins.garden} garden`,
      bins.food && `${bins.food} food`,
    ]
      .filter(Boolean)
      .join(", ") || "—"
  );
}
