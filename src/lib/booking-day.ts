import { WEEKDAYS, type CustomerPlan } from "./crm-types";

// Shared by the details page (for the sidebar summary) and the submitBooking
// action (for the value actually persisted), so both agree on what the "when"
// choice from step 3 resolves to.

/**
 * Turn a submitted yyyy-mm-dd into a display string like "Tue 4 Aug 2026",
 * rejecting garbage and past dates (today is fine; the min attribute is
 * client-side courtesy only).
 */
export function formatCleanDate(raw: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return "";
  const date = new Date(`${raw}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return "";
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date());
  if (raw < today) return "";
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/**
 * Resolve the "when" choice made on the previous step into the collectionDay
 * string we persist: the customer's bin collection day, or (on one-offs only)
 * a specific date. Anything invalid degrades to empty, and the owner confirms
 * the slot by email either way.
 */
export function resolveCollectionDay(
  plan: CustomerPlan,
  when: string,
  binDay: string,
  cleanDate: string,
): string {
  if (plan === "one-off" && when === "date") return formatCleanDate(cleanDate);
  if ((WEEKDAYS as readonly string[]).includes(binDay)) {
    return plan === "monthly" ? binDay : `${binDay} (bin day)`;
  }
  return "";
}
