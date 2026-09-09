import "server-only";

import { cache } from "react";

import { and, asc, count, desc, eq, gte, lt, lte, ne, notInArray, sql, sum, type SQL } from "drizzle-orm";
import { getDb, dbConfigured, type Db } from "./db";
import { activities, customers, jobs, user } from "./db/schema";
import {
  JOB_STATUSES,
  ROUND_INTERVAL_DAYS,
  type CustomerStatus,
  type Job,
  type JobStatus,
  type JobWithCustomer,
} from "./crm-types";

// The operational half of the CRM: every visit is a row here. A monthly
// customer's round is generated ahead in 4-week steps, a one-off is a single
// job. Money rides on the job because the round is paid per clean, so
// "unpaid" is a property of a visit, not of an invoice we never raise.

export {
  JOB_STATUSES,
  ROUND_INTERVAL_DAYS,
  type Job,
  type JobStatus,
  type JobWithCustomer,
} from "./crm-types";

export function jobsConfigured(): boolean {
  return dbConfigured();
}

// --- Dates ------------------------------------------------------------------
// Jobs are date-only ("YYYY-MM-DD"). Formatting through en-CA gives exactly
// that shape, and pinning the zone to Europe/London keeps "today" the owner's
// today rather than the serverless region's.

const isoDate = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: "Europe/London",
});

export function today(): string {
  return isoDate.format(new Date());
}

/** Shift a "YYYY-MM-DD" by whole days, staying in date space (no DST drift). */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const shifted = new Date(Date.UTC(y, m - 1, d + days));
  return shifted.toISOString().slice(0, 10);
}

/** Monday of the week containing `date`, the anchor for "this week" views. */
export function startOfWeek(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const at = new Date(Date.UTC(y, m - 1, d));
  // getUTCDay: 0 = Sunday, so Sunday is six days into the Monday-first week.
  const offset = (at.getUTCDay() + 6) % 7;
  return addDays(date, -offset);
}

export function isValidDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}

function parseJobStatus(value: unknown): JobStatus {
  const status = String(value ?? "");
  return (JOB_STATUSES as readonly string[]).includes(status)
    ? (status as JobStatus)
    : "scheduled";
}

// --- Row mapping ------------------------------------------------------------

type JobRow = typeof jobs.$inferSelect;

function rowToJob(row: JobRow, assignedName = ""): Job {
  return {
    id: row.id,
    customerId: row.customerId,
    scheduledFor: row.scheduledFor,
    status: parseJobStatus(row.status),
    price: row.price,
    paid: row.paid,
    paidAt: row.paidAt?.toISOString() ?? null,
    assignedUserId: row.assignedUserId,
    assignedName,
    notes: row.notes,
    completedAt: row.completedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

async function addActivity(db: Db, customerId: number, summary: string, detail = "") {
  await db.insert(activities).values({ customerId, type: "job", summary, detail });
}

// --- Queries ----------------------------------------------------------------

export type JobFilter = {
  status?: JobStatus | "";
  /** Inclusive "YYYY-MM-DD" bounds. */
  from?: string;
  to?: string;
  customerId?: number;
  /** Only jobs that are done but still owed for. */
  unpaidOnly?: boolean;
  sort?: "date" | "customer" | "price" | "status";
  dir?: "asc" | "desc";
  limit?: number;
  offset?: number;
};

function jobWhere(filter: JobFilter): SQL | undefined {
  const where: SQL[] = [];
  if (filter.status) where.push(eq(jobs.status, filter.status));
  if (filter.from && isValidDate(filter.from)) where.push(gte(jobs.scheduledFor, filter.from));
  if (filter.to && isValidDate(filter.to)) where.push(lte(jobs.scheduledFor, filter.to));
  if (filter.customerId) where.push(eq(jobs.customerId, filter.customerId));
  if (filter.unpaidOnly) {
    where.push(eq(jobs.status, "done"));
    where.push(eq(jobs.paid, false));
  }
  return where.length ? and(...where) : undefined;
}

const customerLabel = sql<string>`coalesce(nullif(${customers.businessName}, ''), nullif(${customers.name}, ''), ${customers.email})`;

/** Jobs with the customer columns a round sheet needs, newest-relevant first. */
export async function listJobs(filter: JobFilter = {}): Promise<JobWithCustomer[]> {
  const db = await getDb();
  if (!db) return [];

  const dir = filter.dir === "asc" ? asc : desc;
  const orderBy =
    filter.sort === "customer"
      ? [dir(sql`lower(${customerLabel})`)]
      : filter.sort === "price"
        ? [dir(jobs.price), desc(jobs.scheduledFor)]
        : filter.sort === "status"
          ? [dir(jobs.status), desc(jobs.scheduledFor)]
          : [dir(jobs.scheduledFor), dir(jobs.id)];

  const rows = await db
    .select({
      job: jobs,
      assignedName: user.name,
      customerName: customerLabel,
      customerPostcode: customers.postcode,
      customerAddress: customers.address,
      customerStatus: customers.status,
    })
    .from(jobs)
    .innerJoin(customers, eq(customers.id, jobs.customerId))
    .leftJoin(user, eq(user.id, jobs.assignedUserId))
    .where(jobWhere(filter))
    .orderBy(...orderBy)
    .limit(filter.limit ?? 200)
    .offset(filter.offset ?? 0);

  return rows.map((row) => ({
    ...rowToJob(row.job, row.assignedName ?? ""),
    customerName: row.customerName || `#${row.job.customerId}`,
    customerPostcode: row.customerPostcode,
    customerAddress: row.customerAddress,
    customerStatus: row.customerStatus as CustomerStatus,
  }));
}

export async function countJobs(filter: JobFilter = {}): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const rows = await db.select({ n: count() }).from(jobs).where(jobWhere(filter));
  return Number(rows[0]?.n ?? 0);
}

/** Every job for one customer, soonest-first among upcoming ones. */
// cache()d: the customer page reads this from the figures and the cleans
// panel, and per-figure boundaries ask again for each tile.
export const listJobsForCustomer = cache(async function listJobsForCustomer(
  customerId: number,
): Promise<Job[]> {
  const db = await getDb();
  if (!db || !Number.isInteger(customerId)) return [];
  const rows = await db
    .select({ job: jobs, assignedName: user.name })
    .from(jobs)
    .leftJoin(user, eq(user.id, jobs.assignedUserId))
    .where(eq(jobs.customerId, customerId))
    .orderBy(desc(jobs.scheduledFor), desc(jobs.id))
    .limit(100);
  return rows.map((row) => rowToJob(row.job, row.assignedName ?? ""));
});

export async function getJob(id: number): Promise<Job | null> {
  const db = await getDb();
  if (!db || !Number.isInteger(id)) return null;
  const rows = await db.select().from(jobs).where(eq(jobs.id, id)).limit(1);
  return rows[0] ? rowToJob(rows[0]) : null;
}

export async function countJobsByStatus(): Promise<Record<string, number>> {
  const db = await getDb();
  if (!db) return {};
  const rows = await db.select({ status: jobs.status, n: count() }).from(jobs).groupBy(jobs.status);
  const counts: Record<string, number> = {};
  for (const row of rows) counts[row.status] = Number(row.n);
  return counts;
}

// --- Mutations --------------------------------------------------------------

export async function createJob(input: {
  customerId: number;
  scheduledFor: string;
  price?: number;
  assignedUserId?: string | null;
  notes?: string;
}): Promise<Job | null> {
  const db = await getDb();
  if (!db || !Number.isInteger(input.customerId) || !isValidDate(input.scheduledFor)) return null;

  // Price defaults to whatever the customer is currently worth per clean, then
  // stays put: repricing the customer must not rewrite booked work.
  let price = input.price;
  if (price === undefined) {
    const rows = await db
      .select({ total: customers.totalPerClean })
      .from(customers)
      .where(eq(customers.id, input.customerId))
      .limit(1);
    price = rows[0]?.total ?? 0;
  }

  const inserted = await db
    .insert(jobs)
    .values({
      customerId: input.customerId,
      scheduledFor: input.scheduledFor,
      price: Math.max(0, Math.trunc(price)),
      assignedUserId: input.assignedUserId || null,
      notes: input.notes ?? "",
    })
    // The customer/day unique index: booking the same day twice is a no-op
    // rather than an error, which is what makes round generation idempotent.
    .onConflictDoNothing()
    .returning();
  if (!inserted[0]) return null;

  await addActivity(db, input.customerId, `Clean booked for ${input.scheduledFor}`);
  return rowToJob(inserted[0]);
}

export async function updateJob(
  id: number,
  input: {
    scheduledFor?: string;
    status?: JobStatus;
    price?: number;
    paid?: boolean;
    assignedUserId?: string | null;
    notes?: string;
  },
) {
  const db = await getDb();
  if (!db || !Number.isInteger(id)) return;
  const before = await getJob(id);
  if (!before) return;

  const patch: Partial<typeof jobs.$inferInsert> = { updatedAt: new Date() };
  if (input.scheduledFor && isValidDate(input.scheduledFor)) {
    patch.scheduledFor = input.scheduledFor;
  }
  if (input.status) {
    patch.status = input.status;
    // Completion time is derived from the status, never entered by hand.
    patch.completedAt = input.status === "done" ? (before.completedAt ? new Date(before.completedAt) : new Date()) : null;
  }
  if (input.price !== undefined) patch.price = Math.max(0, Math.trunc(input.price));
  if (input.paid !== undefined) {
    patch.paid = input.paid;
    patch.paidAt = input.paid ? (before.paidAt ? new Date(before.paidAt) : new Date()) : null;
  }
  if (input.assignedUserId !== undefined) patch.assignedUserId = input.assignedUserId || null;
  if (input.notes !== undefined) patch.notes = input.notes;

  await db.update(jobs).set(patch).where(eq(jobs.id, id));

  const changes: string[] = [];
  if (input.status && input.status !== before.status) {
    changes.push(`marked ${input.status}`);
  }
  if (input.paid !== undefined && input.paid !== before.paid) {
    changes.push(input.paid ? "marked paid" : "marked unpaid");
  }
  if (patch.scheduledFor && patch.scheduledFor !== before.scheduledFor) {
    changes.push(`moved to ${patch.scheduledFor}`);
  }
  if (changes.length) {
    await addActivity(
      db,
      before.customerId,
      `Clean ${before.scheduledFor}: ${changes.join(", ")}`,
    );
  }
}

export async function deleteJob(id: number) {
  const db = await getDb();
  if (!db || !Number.isInteger(id)) return;
  const before = await getJob(id);
  await db.delete(jobs).where(eq(jobs.id, id));
  if (before) {
    await addActivity(db, before.customerId, `Clean ${before.scheduledFor} removed`);
  }
}

/**
 * Top the round back up: for every active monthly customer, book visits every
 * four weeks until they have work scheduled `weeksAhead` out. The unique index
 * on (customer, day) makes this safe to run as often as you like, and the
 * anchor is the customer's last booked visit so an existing round keeps its
 * rhythm instead of being reset to today.
 */
export async function generateUpcomingJobs(weeksAhead = 8): Promise<number> {
  const db = await getDb();
  if (!db) return 0;

  const start = today();
  const horizon = addDays(start, weeksAhead * 7);

  const rows = await db
    .select({
      id: customers.id,
      total: customers.totalPerClean,
      lastScheduled: sql<string | null>`max(${jobs.scheduledFor})`,
    })
    .from(customers)
    .leftJoin(jobs, and(eq(jobs.customerId, customers.id), ne(jobs.status, "cancelled")))
    .where(and(eq(customers.status, "active"), eq(customers.plan, "monthly")))
    .groupBy(customers.id, customers.totalPerClean);

  const values: (typeof jobs.$inferInsert)[] = [];
  for (const row of rows) {
    // No history: start them a week out so there is time to tell them.
    let next = row.lastScheduled
      ? addDays(row.lastScheduled, ROUND_INTERVAL_DAYS)
      : addDays(start, 7);
    // A long-dormant customer's last visit may be months back; walk forward
    // in whole rounds until the next one is in the future.
    while (next < start) next = addDays(next, ROUND_INTERVAL_DAYS);
    while (next <= horizon) {
      values.push({ customerId: row.id, scheduledFor: next, price: row.total });
      next = addDays(next, ROUND_INTERVAL_DAYS);
    }
  }
  if (values.length === 0) return 0;

  const inserted = await db.insert(jobs).values(values).onConflictDoNothing().returning({
    id: jobs.id,
    customerId: jobs.customerId,
    scheduledFor: jobs.scheduledFor,
  });
  if (inserted.length) {
    await db.insert(activities).values(
      inserted.map((job) => ({
        customerId: job.customerId,
        type: "job" as const,
        summary: `Clean booked for ${job.scheduledFor}`,
      })),
    );
  }
  return inserted.length;
}

// --- Aggregates for the dashboard ------------------------------------------

export type JobTotals = { jobs: number; value: number };

async function totals(db: Db, where: SQL | undefined): Promise<JobTotals> {
  const rows = await db
    .select({ n: count(), value: sum(jobs.price) })
    .from(jobs)
    .where(where);
  return { jobs: Number(rows[0]?.n ?? 0), value: Number(rows[0]?.value ?? 0) };
}

export type ScheduleSummary = {
  dueToday: number;
  dueThisWeek: number;
  overdue: number;
  completedThisMonth: JobTotals;
  outstanding: JobTotals;
};

/** The numbers the dashboard leads with, in one round trip each. */
// cache()d: the dashboard's Stats and Revenue panels both read this.
export const scheduleSummary = cache(async function scheduleSummary(): Promise<ScheduleSummary> {
  const db = await getDb();
  const empty: ScheduleSummary = {
    dueToday: 0,
    dueThisWeek: 0,
    overdue: 0,
    completedThisMonth: { jobs: 0, value: 0 },
    outstanding: { jobs: 0, value: 0 },
  };
  if (!db) return empty;

  const now = today();
  const weekStart = startOfWeek(now);
  const weekEnd = addDays(weekStart, 6);
  const monthStart = `${now.slice(0, 7)}-01`;
  const scheduled = eq(jobs.status, "scheduled");

  const [dueToday, dueThisWeek, overdue, completedThisMonth, outstanding] = await Promise.all([
    countJobsWhere(db, and(scheduled, eq(jobs.scheduledFor, now))),
    countJobsWhere(db, and(scheduled, gte(jobs.scheduledFor, weekStart), lte(jobs.scheduledFor, weekEnd))),
    countJobsWhere(db, and(scheduled, lt(jobs.scheduledFor, now))),
    totals(db, and(eq(jobs.status, "done"), gte(jobs.scheduledFor, monthStart))),
    totals(db, and(eq(jobs.status, "done"), eq(jobs.paid, false))),
  ]);

  return { dueToday, dueThisWeek, overdue, completedThisMonth, outstanding };
});

async function countJobsWhere(db: Db, where: SQL | undefined): Promise<number> {
  const rows = await db.select({ n: count() }).from(jobs).where(where);
  return Number(rows[0]?.n ?? 0);
}

/** Cleans completed and their value, per month, oldest first. For the chart. */
export async function monthlyRevenue(months = 6): Promise<{ month: string; jobs: number; value: number }[]> {
  const db = await getDb();
  if (!db) return [];
  const from = `${addDays(today(), -Math.max(1, months) * 31).slice(0, 7)}-01`;
  const month = sql<string>`to_char(${jobs.scheduledFor}, 'YYYY-MM')`;
  const rows = await db
    .select({ month, n: count(), value: sum(jobs.price) })
    .from(jobs)
    .where(and(eq(jobs.status, "done"), gte(jobs.scheduledFor, from)))
    .groupBy(month)
    .orderBy(asc(month));
  return rows.map((row) => ({
    month: row.month,
    jobs: Number(row.n),
    value: Number(row.value ?? 0),
  }));
}

/** Customers with no scheduled work left, so the round can be topped up. */
export async function customersMissingSchedule(limit = 20): Promise<
  { id: number; name: string; postcode: string }[]
> {
  const db = await getDb();
  if (!db) return [];
  const booked = db
    .select({ id: jobs.customerId })
    .from(jobs)
    .where(and(eq(jobs.status, "scheduled"), gte(jobs.scheduledFor, today())));
  const rows = await db
    .select({ id: customers.id, name: customerLabel, postcode: customers.postcode })
    .from(customers)
    .where(and(eq(customers.status, "active"), notInArray(customers.id, booked)))
    .orderBy(asc(customers.id))
    .limit(limit);
  return rows.map((row) => ({ id: row.id, name: row.name || `#${row.id}`, postcode: row.postcode }));
}
