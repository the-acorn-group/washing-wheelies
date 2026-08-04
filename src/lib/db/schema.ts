import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

// D1 is SQLite, so the Postgres types this schema used map as follows:
//   serial      -> integer primary key autoincrement
//   boolean     -> integer in "boolean" mode (0/1)
//   timestamptz -> integer in "timestamp" mode (unix seconds, always UTC)
// Drizzle still hands application code `Date` objects either way, so callers
// are unchanged.

const createdAt = () =>
  integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`);
const updatedAt = () =>
  integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`);

// --- CRM -------------------------------------------------------------------

export const customers = sqliteTable(
  "customers",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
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
    abandonedReminderAt: integer("abandoned_reminder_at", { mode: "timestamp" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("customers_email_idx").on(t.email)],
);

export const activities = sqliteTable(
  "activities",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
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

// --- Booking drafts ---------------------------------------------------------
// The whole booking flow's state. It used to ride in the query string, which
// made for very long, ugly URLs and long resume links in emails; now the steps
// read and write a row here and the URLs stay clean (/book/bins, /book/when).
//
// The token is both the cookie value (httpOnly, scoped to /book) and the `t`
// in an emailed resume link, so opening that link on a different device adopts
// the same draft there.
//
// D1 rather than the adapter's KV session store: KV is eventually consistent,
// and a linear multi-step form writing on one step and reading on the next
// can't rely on that.

export const bookingDrafts = sqliteTable("booking_drafts", {
  token: text("token").primaryKey(),
  /** JSON DraftState — see src/lib/booking-session.ts. Re-validated on read. */
  state: text("state").notNull(),
  email: text("email").notNull().default(""),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
});

// --- Web push ---------------------------------------------------------------
// One row per admin device that opted in to notifications. Endpoint is the
// push service URL and is unique per browser/device subscription.

export const pushSubscriptions = sqliteTable(
  "push_subscriptions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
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

export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
  image: text("image"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  role: text("role"),
  banned: integer("banned", { mode: "boolean" }).default(false),
  banReason: text("ban_reason"),
  banExpires: integer("ban_expires", { mode: "timestamp" }),
});

export const session = sqliteTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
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

export const account = sqliteTable(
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
    accessTokenExpiresAt: integer("access_token_expires_at", { mode: "timestamp" }),
    refreshTokenExpiresAt: integer("refresh_token_expires_at", { mode: "timestamp" }),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = sqliteTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});
