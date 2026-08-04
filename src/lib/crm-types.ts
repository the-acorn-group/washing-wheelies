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
  | "update";

// The row shapes the admin renders. They live here rather than in lib/crm.ts
// so React islands can import them without pulling the server-only module
// (and its `cloudflare:workers` import) into the client bundle.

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
};

export type Activity = {
  id: number;
  customerId: number;
  type: ActivityType;
  summary: string;
  detail: string;
  createdAt: string;
};
