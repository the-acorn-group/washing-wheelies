// Client-safe CRM domain constants and types. lib/crm.ts (server-only)
// re-exports these for server callers; client components import from here.

export const CUSTOMER_STATUSES = [
  "lead",
  "waitlist",
  "pending",
  "active",
  "paused",
  "cancelled",
] as const;
export type CustomerStatus = (typeof CUSTOMER_STATUSES)[number];

export type CustomerKind = "residential" | "commercial";

export const CUSTOMER_PLANS = ["monthly", "one-off"] as const;
export type CustomerPlan = (typeof CUSTOMER_PLANS)[number];

export const PLAN_LABELS: Record<CustomerPlan, string> = {
  monthly: "Every 4 weeks",
  "one-off": "One-off clean",
};

// Days the councils we cover run collection rounds; one-off bookings pick one
// of these as their "clean on my bin day" option.
export const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export type ActivityType =
  | "booking"
  | "commercial"
  | "contact"
  | "waitlist"
  | "note"
  | "update"
  | "job"
  | "task"
  | "tag";

// The row shapes the admin renders. They live here rather than in lib/crm.ts
// so React islands can import them without pulling the server-only module
// into the client bundle.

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
  plan: CustomerPlan;
  status: CustomerStatus;
  collectionDay: string;
  accessNotes: string;
  createdAt: string;
  updatedAt: string;
  /** Populated by the admin queries only; the capture paths leave it empty. */
  tags: Tag[];
};

export type Activity = {
  id: number;
  customerId: number;
  type: ActivityType;
  summary: string;
  detail: string;
  createdAt: string;
};

// --- Jobs -------------------------------------------------------------------

export const JOB_STATUSES = ["scheduled", "done", "skipped", "cancelled"] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

/** Days between visits on the every-4-weeks round. */
export const ROUND_INTERVAL_DAYS = 28;

export type Job = {
  id: number;
  customerId: number;
  /** "YYYY-MM-DD". */
  scheduledFor: string;
  status: JobStatus;
  price: number;
  paid: boolean;
  paidAt: string | null;
  assignedUserId: string | null;
  assignedName: string;
  notes: string;
  completedAt: string | null;
  createdAt: string;
};

/** A job with the customer columns the schedule needs to render a round. */
export type JobWithCustomer = Job & {
  customerName: string;
  customerPostcode: string;
  customerAddress: string;
  customerStatus: CustomerStatus;
};

// --- Tasks ------------------------------------------------------------------

export type Task = {
  id: number;
  title: string;
  detail: string;
  /** "YYYY-MM-DD", or "" for someday/maybe. */
  dueOn: string;
  customerId: number | null;
  customerName: string;
  assignedUserId: string | null;
  assignedName: string;
  doneAt: string | null;
  createdAt: string;
};

// --- Tags -------------------------------------------------------------------

export const TAG_COLORS = [
  "slate",
  "green",
  "amber",
  "sky",
  "violet",
  "rose",
] as const;
export type TagColor = (typeof TAG_COLORS)[number];

export const TAG_MAX_LENGTH = 32;

export type Tag = {
  id: number;
  name: string;
  color: TagColor;
  /** Only populated by the queries that count usage (the tag manager). */
  customerCount?: number;
};
