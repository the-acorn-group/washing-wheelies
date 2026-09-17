import {
  boolean,
  date,
  index,
  integer,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

// --- Retired: the CRM, now in Packed Day -----------------------------------
// Everything from here down to booking_drafts, and push_subscriptions and the
// Better Auth tables after it, belonged to the admin that moved to Packed Day.
// Nothing in the app reads or writes them. They stay defined so no migration
// drops them before `npm run db:export-to-packed-day` has copied them across
// and the copy has been checked; retire them with a migration after that.


export const customers = pgTable(
  "customers",
  {
    id: serial("id").primaryKey(),
    ref: text("ref").notNull().default(""),
    kind: text("kind").notNull().default("residential"),
    name: text("name").notNull().default(""),
    businessName: text("business_name").notNull().default(""),
    email: text("email").notNull().default(""),
    phone: text("phone").notNull().default(""),
    address: text("address").notNull().default(""),
    postcode: text("postcode").notNull().default(""),
    binsGeneral: integer("bins_general").notNull().default(0),
    binsRecycling: integer("bins_recycling").notNull().default(0),
    binsGarden: integer("bins_garden").notNull().default(0),
    binsFood: integer("bins_food").notNull().default(0),
    totalPerClean: integer("total_per_clean").notNull().default(0),
    plan: text("plan").notNull().default("monthly"),
    status: text("status").notNull().default("lead"),
    collectionDay: text("collection_day").notNull().default(""),
    accessNotes: text("access_notes").notNull().default(""),
    // Booking-resume: the last in-progress booking URL (set when someone asks
    // us to email them a link), cleared on a completed booking. The timestamp
    // records when we sent an abandoned-booking reminder, so we only nudge once.
    draftUrl: text("draft_url").notNull().default(""),
    abandonedReminderAt: timestamp("abandoned_reminder_at", { withTimezone: true }),
    // Bearer token addressing this customer's message thread: it is the
    // plus-tag on the per-thread Reply-To and the path segment of the hosted
    // reply link. Minted on the first message out, so it is nullable rather
    // than the usual notNull default (unique can't tolerate a shared "").
    threadToken: text("thread_token").unique(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("customers_email_idx").on(t.email)],
);

export const activities = pgTable(
  "activities",
  {
    id: serial("id").primaryKey(),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    summary: text("summary").notNull().default(""),
    detail: text("detail").notNull().default(""),
    createdAt: createdAt(),
  },
  (t) => [index("activities_customer_idx").on(t.customerId)],
);

// --- Jobs -------------------------------------------------------------------
// One row per visit: the operational half of the CRM. A monthly customer gets
// a job every four weeks (generated ahead by `generateUpcomingJobs()`), a
// one-off gets a single row. Money is tracked here rather than on invoices
// because the round is paid per clean, so a job is both the work and the sale.

export const jobs = pgTable(
  "jobs",
  {
    id: serial("id").primaryKey(),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    /** Date-only, "YYYY-MM-DD": a round is planned by day, never by clock time. */
    scheduledFor: date("scheduled_for", { mode: "string" }).notNull(),
    /** "scheduled" | "done" | "skipped" | "cancelled", see lib/crm-types.ts. */
    status: text("status").notNull().default("scheduled"),
    /** Whole pounds, snapshotted off the customer so a later price change
     *  never rewrites what a past clean was worth. */
    price: integer("price").notNull().default(0),
    paid: boolean("paid").notNull().default(false),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    /** Which admin is doing the round. Kept if the account is later removed. */
    assignedUserId: text("assigned_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    notes: text("notes").notNull().default(""),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("jobs_customer_idx").on(t.customerId),
    index("jobs_scheduled_idx").on(t.scheduledFor),
    index("jobs_status_idx").on(t.status),
    // One visit per customer per day: what makes generating the next round
    // idempotent, so re-running it never doubles a customer up.
    uniqueIndex("jobs_customer_day_idx").on(t.customerId, t.scheduledFor),
  ],
);

// --- Tasks ------------------------------------------------------------------
// The follow-up list. A task may hang off a customer (chase a payment, call
// about a missed bin) or stand alone (order more brushes).

export const tasks = pgTable(
  "tasks",
  {
    id: serial("id").primaryKey(),
    title: text("title").notNull(),
    detail: text("detail").notNull().default(""),
    /** Date-only, "YYYY-MM-DD". Empty means someday/maybe. */
    dueOn: date("due_on", { mode: "string" }),
    customerId: integer("customer_id").references(() => customers.id, {
      onDelete: "cascade",
    }),
    assignedUserId: text("assigned_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    /** Null while open; the timestamp it was ticked off once done. */
    doneAt: timestamp("done_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("tasks_due_idx").on(t.dueOn),
    index("tasks_customer_idx").on(t.customerId),
    index("tasks_done_idx").on(t.doneAt),
  ],
);

// --- Tags -------------------------------------------------------------------
// Free-form segmentation of the customer base ("hard access", "cash only",
// "referred by Kev"). Names are unique case-insensitively, enforced on the
// lowered name so "Cash only" and "cash only" can not both exist.

export const tags = pgTable(
  "tags",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    /** A key into TAG_COLORS (lib/crm-types.ts), not a raw CSS colour. */
    color: text("color").notNull().default("slate"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("tags_name_idx").on(sql`lower(${t.name})`)],
);

export const customerTags = pgTable(
  "customer_tags",
  {
    customerId: integer("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    tagId: integer("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.customerId, t.tagId] }),
    index("customer_tags_tag_idx").on(t.tagId),
  ],
);

// --- Messages ---------------------------------------------------------------
// Two-way conversation with a customer, one thread per customer row. Outbound
// messages are written here and emailed; inbound ones arrive either as a real
// email reply (Resend inbound -> /api/inbound/email) or from the tokenised
// reply page on the site, and are the same row either way.

export const messages = pgTable(
  "messages",
  {
    id: serial("id").primaryKey(),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    /** "out" (us to them) or "in" (them to us). */
    direction: text("direction").notNull(),
    body: text("body").notNull().default(""),
    /** Admin name for outbound, the customer's own name for inbound. */
    authorName: text("author_name").notNull().default(""),
    /** Which admin sent it; kept if the account is later removed. */
    authorUserId: text("author_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    /** How it travelled: "email" both ways, or "web" for the reply page. */
    channel: text("channel").notNull().default("email"),
    /** Resend's id for the sent or received email. Also the dedupe key for
     *  redelivered inbound webhooks, which Resend retries on any non-2xx. */
    externalId: text("external_id").notNull().default(""),
    /** Inbound only: when an admin last opened the thread. Null = unread. */
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index("messages_customer_idx").on(t.customerId),
    index("messages_external_idx").on(t.externalId),
  ],
);

// --- Booking drafts ---------------------------------------------------------
// The whole booking flow's state. It used to ride in the query string, which
// made for very long, ugly URLs and long resume links in emails; now the steps
// read and write a row here and the URLs stay clean (/book/bins, /book/when).
//
// The token is both the cookie value (httpOnly, scoped to /book) and the `t`
// in an emailed resume link, so opening that link on a different device adopts
// the same draft there.

export const bookingDrafts = pgTable("booking_drafts", {
  token: text("token").primaryKey(),
  /** JSON DraftState, see lib/booking-session.ts. Re-validated on read. */
  state: text("state").notNull(),
  email: text("email").notNull().default(""),
  /** When the abandoned-booking reminder went. Null while it hasn't, and
   *  reset by asking for another quote, which re-arms it. */
  remindedAt: timestamp("reminded_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

// --- Web push ---------------------------------------------------------------
// One row per admin device that opted in to notifications. Endpoint is the
// push service URL and is unique per browser/device subscription.

export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: serial("id").primaryKey(),
    endpoint: text("endpoint").notNull().unique(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [index("push_subscriptions_user_idx").on(t.userId)],
);

// --- Better Auth (email/password + admin plugin) ----------------------------
// Field keys must match Better Auth's field names exactly (see
// `getAuthTables()`); the SQL column names are free to stay snake_case.

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  role: text("role"),
  banned: boolean("banned").default(false),
  banReason: text("ban_reason"),
  banExpires: timestamp("ban_expires", { withTimezone: true }),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    impersonatedBy: text("impersonated_by"),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});
