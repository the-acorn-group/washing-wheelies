// The booking flow's plan vocabulary, client-safe. The CRM itself lives in
// Packed Day now (lib/packed-day.ts), which calls the monthly round
// "recurring".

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
