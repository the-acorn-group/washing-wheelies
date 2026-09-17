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

/** Days ahead Packed Day takes a booking for, tomorrow included. */
const BOOKING_WINDOW_DAYS = 60;

function addDays(day: string, days: number): string {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function londonToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date());
}

/** The furthest-out day a booking can be for, "YYYY-MM-DD": the date picker's max. */
export function lastBookableDay(): string {
  return addDays(londonToday(), BOOKING_WINDOW_DAYS);
}

/**
 * The calendar day a booking goes on the schedule for, "YYYY-MM-DD", or "" when
 * there isn't one Packed Day would take. A chosen date is used as it is, moved
 * to tomorrow if it is today; a bin day is the next of that weekday after
 * today. Either way it is a first visit for the owner to confirm, as the
 * collection day always was.
 */
export function bookingDayFor(
  plan: CustomerPlan,
  when: string,
  binDay: string,
  cleanDate: string,
): string {
  const first = addDays(londonToday(), 1);
  const last = lastBookableDay();

  if (plan === "one-off" && when === "date") {
    if (!formatCleanDate(cleanDate)) return "";
    const day = cleanDate < first ? first : cleanDate;
    return day <= last ? day : "";
  }

  const weekday = (WEEKDAYS as readonly string[]).indexOf(binDay);
  if (weekday === -1) return "";
  // getUTCDay: Sunday 0, so Monday (index 0 in WEEKDAYS) is 1.
  for (let day = first; day <= last; day = addDays(day, 1)) {
    if (new Date(`${day}T12:00:00Z`).getUTCDay() === weekday + 1) return day;
  }
  return "";
}
