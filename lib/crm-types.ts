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

export type ActivityType =
  | "booking"
  | "commercial"
  | "contact"
  | "waitlist"
  | "note"
  | "update";
