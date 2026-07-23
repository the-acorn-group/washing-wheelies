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
