import "server-only";

import { cache } from "react";

import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  isNull,
  lte,
  ne,
  or,
  sql,
  sum,
  type SQL,
} from "drizzle-orm";
import { getDb, dbConfigured, type Db } from "./db";
import { activities, customerTags, customers } from "./db/schema";
import { tagsForCustomers } from "./tags";

// Tiny CRM persistence layer on Drizzle. See lib/db for how the database is
// resolved (DATABASE_URL, or a no-op when it isn't set).

export {
  CUSTOMER_PLANS,
  CUSTOMER_STATUSES,
  PLAN_LABELS,
  type Activity,
  type ActivityType,
  type Customer,
  type CustomerKind,
  type CustomerPlan,
  type CustomerStatus,
} from "./crm-types";
import {
  CUSTOMER_PLANS,
  CUSTOMER_STATUSES,
  PLAN_LABELS,
  type Activity,
  type ActivityType,
  type Customer,
  type CustomerPlan,
  type CustomerStatus,
} from "./crm-types";

export function crmConfigured(): boolean {
  return dbConfigured();
}

type CustomerRow = typeof customers.$inferSelect;
type CustomerPatch = Partial<typeof customers.$inferInsert>;

function rowToCustomer(row: CustomerRow): Customer {
  const status = row.status as CustomerStatus;
  const plan = row.plan as CustomerPlan;
  return {
    id: row.id,
    ref: row.ref,
    kind: row.kind === "commercial" ? "commercial" : "residential",
    name: row.name,
    businessName: row.businessName,
    email: row.email,
    phone: row.phone,
    address: row.address,
    postcode: row.postcode,
    bins: {
      general: row.binsGeneral,
      recycling: row.binsRecycling,
      garden: row.binsGarden,
      food: row.binsFood,
    },
    totalPerClean: row.totalPerClean,
    plan: CUSTOMER_PLANS.includes(plan) ? plan : "monthly",
    status: CUSTOMER_STATUSES.includes(status) ? status : "lead",
    collectionDay: row.collectionDay,
    accessNotes: row.accessNotes,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    // Filled in by the admin queries below; the capture paths never read it.
    tags: [],
  };
}

function rowToActivity(row: typeof activities.$inferSelect): Activity {
  return {
    id: row.id,
    customerId: row.customerId,
    type: row.type as ActivityType,
    summary: row.summary,
    detail: row.detail,
    createdAt: row.createdAt.toISOString(),
  };
}

async function findByEmail(db: Db, email: string): Promise<Customer | null> {
  if (!email) return null;
  const rows = await db
    .select()
    .from(customers)
    .where(sql`lower(${customers.email}) = ${email.toLowerCase()}`)
    .limit(1);
  return rows[0] ? rowToCustomer(rows[0]) : null;
}

async function insertCustomer(db: Db, fields: CustomerPatch): Promise<number> {
  const rows = await db.insert(customers).values(fields).returning({ id: customers.id });
  return rows[0].id;
}

async function updateCustomer(db: Db, id: number, fields: CustomerPatch) {
  await db
    .update(customers)
    .set({ ...fields, updatedAt: new Date() })
    .where(eq(customers.id, id));
}

async function addActivity(
  db: Db,
  customerId: number,
  type: ActivityType,
  summary: string,
  detail = "",
) {
  await db.insert(activities).values({ customerId, type, summary, detail });
}

// --- Inbound capture (called from the public form handlers) ----------------
// These never throw: losing a CRM record must not break a booking email.
// Each generates the customer-facing reference itself and returns it with the
// customer id (id is null when persistence is off or the write failed) so the
// emails, confirmation pages and internal CRM deep-links all share one ref.

export type RecordResult = { id: number | null; ref: string };

function makeRef(prefix: "WW" | "COM" | "MSG"): string {
  const part = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${part}`;
}

export async function recordBooking(input: {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  notes: string;
  postcode: string;
  plan: CustomerPlan;
  bins: { general: number; recycling: number; garden: number; food: number };
  totalPerClean: number;
  collectionDay?: string;
}): Promise<RecordResult> {
  const ref = makeRef("WW");
  try {
    const db = await getDb();
    if (!db) return { id: null, ref };

    const fields: CustomerPatch = {
      ref,
      kind: "residential",
      name: `${input.firstName} ${input.lastName}`.trim(),
      email: input.email,
      phone: input.phone,
      address: input.address,
      postcode: input.postcode,
      binsGeneral: input.bins.general,
      binsRecycling: input.bins.recycling,
      binsGarden: input.bins.garden,
      binsFood: input.bins.food,
      totalPerClean: input.totalPerClean,
      plan: input.plan,
      accessNotes: input.notes,
      // A completed booking is no longer abandoned: clear the resume draft so
      // the recovery cron never chases someone who finished.
      draftUrl: "",
      abandonedReminderAt: null,
    };
    // Only set when the booking chose one, so a re-booking without a choice
    // never wipes a collection day the admin has already filled in.
    if (input.collectionDay) fields.collectionDay = input.collectionDay;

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
      [
        `Booking ${ref}`,
        PLAN_LABELS[input.plan],
        binSummary,
        `£${input.totalPerClean}/clean`,
        input.collectionDay,
      ]
        .filter(Boolean)
        .join(" · "),
      input.notes,
    );
    return { id, ref };
  } catch (err) {
    console.error("[crm] failed to record booking", err);
    return { id: null, ref };
  }
}

export async function recordCommercialEnquiry(input: {
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  address: string;
  binSummary: string;
  frequency: string;
  notes: string;
}): Promise<RecordResult> {
  const ref = makeRef("COM");
  try {
    const db = await getDb();
    if (!db) return { id: null, ref };

    const fields: CustomerPatch = {
      ref,
      kind: "commercial",
      name: input.contactName,
      businessName: input.businessName,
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
      `Commercial enquiry ${ref}`,
      [
        input.binSummary && `Bins: ${input.binSummary}`,
        input.frequency && `Frequency: ${input.frequency}`,
        input.notes,
      ]
        .filter(Boolean)
        .join("\n"),
    );
    return { id, ref };
  } catch (err) {
    console.error("[crm] failed to record commercial enquiry", err);
    return { id: null, ref };
  }
}

export async function recordContactMessage(input: {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}): Promise<RecordResult> {
  const ref = makeRef("MSG");
  try {
    const db = await getDb();
    if (!db) return { id: null, ref };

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
        ref,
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
      `Message ${ref} · ${input.subject || "General"}`,
      input.message,
    );
    return { id, ref };
  } catch (err) {
    console.error("[crm] failed to record contact message", err);
    return { id: null, ref };
  }
}

export async function recordWaitlistSignup(
  email: string,
  postcode: string,
): Promise<number | null> {
  try {
    const db = await getDb();
    if (!db || !email) return null;

    const existing = await findByEmail(db, email);
    let id: number;
    if (existing) {
      id = existing.id;
      const fields: CustomerPatch = {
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
    return id;
  } catch (err) {
    console.error("[crm] failed to record waitlist signup", err);
    return null;
  }
}

// Someone asked us to email them a link to finish their booking later. Capture
// them as a lead (so an abandoned booking is still a contact) and log the
// resume link. Never throws, a CRM hiccup must not stop the email going out.
export async function recordResumeRequest(input: {
  email: string;
  postcode: string;
  draftUrl: string;
}): Promise<void> {
  try {
    const db = await getDb();
    if (!db || !input.email) return;

    const existing = await findByEmail(db, input.email);
    let id: number;
    // Store the draft URL and re-arm the reminder (null) so a fresh request
    // resets the abandoned-booking clock; never downgrade an existing status.
    const patch: CustomerPatch = {
      draftUrl: input.draftUrl,
      abandonedReminderAt: null,
    };
    if (existing) {
      id = existing.id;
      if (!existing.postcode && input.postcode) patch.postcode = input.postcode;
      await updateCustomer(db, id, patch);
    } else {
      id = await insertCustomer(db, {
        email: input.email,
        postcode: input.postcode,
        status: "lead",
        ...patch,
      });
    }

    await addActivity(
      db,
      id,
      "note",
      `Requested a link to finish their booking · ${input.postcode || "no postcode"}`,
      input.draftUrl,
    );
  } catch (err) {
    console.error("[crm] failed to record resume request", err);
  }
}

export type AbandonedDraft = {
  id: number;
  email: string;
  postcode: string;
  draftUrl: string;
};

// Candidates for an abandoned-booking reminder: an unfinished draft, no
// reminder sent yet, last touched between one hour and seven days ago (a short
// grace period before we nudge, and we give up on anything older). Called from
// the recovery cron.
export async function listAbandonedDrafts(): Promise<AbandonedDraft[]> {
  const db = await getDb();
  if (!db) return [];
  const now = Date.now();
  const oneHourAgo = new Date(now - 60 * 60 * 1000);
  const sevenDaysAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
  const rows = await db
    .select({
      id: customers.id,
      email: customers.email,
      postcode: customers.postcode,
      draftUrl: customers.draftUrl,
    })
    .from(customers)
    .where(
      and(
        ne(customers.draftUrl, ""),
        isNull(customers.abandonedReminderAt),
        lte(customers.updatedAt, oneHourAgo),
        gte(customers.updatedAt, sevenDaysAgo),
      ),
    )
    .limit(100);
  return rows.filter((r) => r.email);
}

export async function markAbandonedReminded(id: number) {
  const db = await getDb();
  if (!db) return;
  await db
    .update(customers)
    .set({ abandonedReminderAt: new Date() })
    .where(eq(customers.id, id));
}

// --- Admin queries (these throw on failure so the admin UI surfaces it) ----

export type CustomerSort = "updated" | "created" | "name" | "postcode" | "status" | "value";

export type CustomerFilter = {
  status?: CustomerStatus | "";
  search?: string;
  /** Only customers carrying this tag id. */
  tagId?: number;
  sort?: CustomerSort;
  dir?: "asc" | "desc";
  limit?: number;
  offset?: number;
};

function customerWhere(filter: CustomerFilter): SQL | undefined {
  const where: SQL[] = [];
  if (filter.status) {
    where.push(eq(customers.status, filter.status));
  }
  if (filter.search) {
    const pattern = `%${filter.search}%`;
    const match = or(
      ilike(customers.name, pattern),
      ilike(customers.businessName, pattern),
      ilike(customers.email, pattern),
      ilike(customers.phone, pattern),
      ilike(customers.postcode, pattern),
      ilike(customers.address, pattern),
      ilike(customers.ref, pattern),
    );
    if (match) where.push(match);
  }
  if (filter.tagId) {
    // A semi-join rather than an INNER JOIN: a customer carrying the tag
    // appears once however many other tags they also have.
    where.push(
      sql`exists (select 1 from ${customerTags} where ${customerTags.customerId} = ${customers.id} and ${customerTags.tagId} = ${filter.tagId})`,
    );
  }
  return where.length ? and(...where) : undefined;
}

const displayName = sql<string>`coalesce(nullif(${customers.businessName}, ''), nullif(${customers.name}, ''), ${customers.email})`;

export async function listCustomers(filter: CustomerFilter = {}): Promise<Customer[]> {
  const db = await getDb();
  if (!db) return [];

  const dir = filter.dir === "asc" ? asc : desc;
  const orderBy =
    filter.sort === "name"
      ? [dir(sql`lower(${displayName})`)]
      : filter.sort === "postcode"
        ? [dir(customers.postcode)]
        : filter.sort === "status"
          ? [dir(customers.status), desc(customers.updatedAt)]
          : filter.sort === "value"
            ? [dir(customers.totalPerClean), desc(customers.updatedAt)]
            : filter.sort === "created"
              ? [dir(customers.createdAt)]
              : [dir(customers.updatedAt)];

  const rows = await db
    .select()
    .from(customers)
    .where(customerWhere(filter))
    .orderBy(...orderBy)
    .limit(filter.limit ?? 500)
    .offset(filter.offset ?? 0);

  // One extra round trip for the whole page's tags, rather than one per row.
  const byCustomer = await tagsForCustomers(rows.map((row) => row.id));
  return rows.map((row) => ({
    ...rowToCustomer(row),
    tags: byCustomer.get(row.id) ?? [],
  }));
}

export async function countCustomers(filter: CustomerFilter = {}): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const rows = await db.select({ n: count() }).from(customers).where(customerWhere(filter));
  return Number(rows[0]?.n ?? 0);
}

// cache()d: the dashboard's Pipeline panel asks once per row so the labels
// can be static and only the figures stream.
export const countCustomersByStatus = cache(
  async function countCustomersByStatus(): Promise<Record<string, number>> {
    const db = await getDb();
    if (!db) return {};
    const rows = await db
      .select({ status: customers.status, n: count() })
      .from(customers)
      .groupBy(customers.status);
    const counts: Record<string, number> = {};
    for (const row of rows) counts[row.status] = Number(row.n);
    return counts;
  },
);

export async function getCustomer(id: number): Promise<Customer | null> {
  const db = await getDb();
  if (!db || !Number.isInteger(id)) return null;
  const rows = await db.select().from(customers).where(eq(customers.id, id)).limit(1);
  if (!rows[0]) return null;
  const byCustomer = await tagsForCustomers([id]);
  return { ...rowToCustomer(rows[0]), tags: byCustomer.get(id) ?? [] };
}

export async function listActivities(customerId: number): Promise<Activity[]> {
  const db = await getDb();
  if (!db) return [];
  const rows = await db
    .select()
    .from(activities)
    .where(eq(activities.customerId, customerId))
    .orderBy(desc(activities.createdAt), desc(activities.id))
    .limit(200);
  return rows.map(rowToActivity);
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
    plan: CustomerPlan;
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
    businessName: input.businessName,
    email: input.email,
    phone: input.phone,
    address: input.address,
    postcode: input.postcode,
    plan: input.plan,
    status: input.status,
    collectionDay: input.collectionDay,
    accessNotes: input.accessNotes,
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
      .join(", ") || "-"
  );
}

// --- Dashboard aggregates ---------------------------------------------------

export type BookSummary = {
  activeCustomers: number;
  monthlyCustomers: number;
  /** What one full round of the active monthly customers is worth. */
  perRoundValue: number;
  newThisMonth: number;
};

/**
 * The headline numbers for the dashboard. Recurring value is derived from the
 * customer book (active + monthly + their per-clean price) rather than from
 * completed jobs, so it reads as "what the round is worth" even before any
 * work has been logged.
 */
// cache()d: the dashboard reads this from two panels, and one round trip
// per request is the point of giving each panel its own boundary.
export const bookSummary = cache(async function bookSummary(): Promise<BookSummary> {
  const db = await getDb();
  if (!db) {
    return { activeCustomers: 0, monthlyCustomers: 0, perRoundValue: 0, newThisMonth: 0 };
  }

  const active = eq(customers.status, "active");
  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);

  const [activeRows, monthlyRows, newRows] = await Promise.all([
    db.select({ n: count() }).from(customers).where(active),
    db
      .select({ n: count(), value: sum(customers.totalPerClean) })
      .from(customers)
      .where(and(active, eq(customers.plan, "monthly"))),
    db.select({ n: count() }).from(customers).where(gte(customers.createdAt, monthStart)),
  ]);

  return {
    activeCustomers: Number(activeRows[0]?.n ?? 0),
    monthlyCustomers: Number(monthlyRows[0]?.n ?? 0),
    perRoundValue: Number(monthlyRows[0]?.value ?? 0),
    newThisMonth: Number(newRows[0]?.n ?? 0),
  };
});

export type RecentActivity = Activity & { customerName: string };

/** The whole book's timeline, newest first, for the dashboard's right rail. */
export async function listRecentActivity(limit = 10): Promise<RecentActivity[]> {
  const db = await getDb();
  if (!db) return [];
  const rows = await db
    .select({ activity: activities, customerName: displayName })
    .from(activities)
    .innerJoin(customers, eq(customers.id, activities.customerId))
    .orderBy(desc(activities.createdAt), desc(activities.id))
    .limit(limit);
  return rows.map((row) => ({
    ...rowToActivity(row.activity),
    customerName: row.customerName || `#${row.activity.customerId}`,
  }));
}
