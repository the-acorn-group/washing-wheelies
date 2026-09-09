import type { ActivityType, CustomerStatus, JobStatus, TagColor } from "./crm-types";

// Shared by server and client components, keep this module free of any
// runtime import from server-only files (types are erased at compile time).

export const STATUS_LABELS: Record<CustomerStatus, string> = {
  lead: "Lead",
  waitlist: "Waitlist",
  pending: "Pending",
  active: "Active",
  paused: "Paused",
  cancelled: "Cancelled",
};

export const STATUS_BADGE_CLASSES: Record<CustomerStatus, string> = {
  lead: "bg-black/5 text-(--brand-forest-deep)/70",
  waitlist: "bg-sky-100 text-sky-900",
  pending: "bg-(--ww-amber)/20 text-(--ww-amber-deep)",
  active: "bg-emerald-100 text-emerald-900",
  paused: "bg-violet-100 text-violet-900",
  cancelled: "bg-rose-100 text-rose-900",
};

export const ACTIVITY_LABELS: Record<ActivityType, string> = {
  booking: "Booking",
  commercial: "Commercial enquiry",
  contact: "Contact message",
  waitlist: "Waitlist",
  note: "Note",
  update: "Update",
  job: "Job",
  task: "Task",
  tag: "Tag",
};

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/London",
});

export function formatDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : dateFormat.format(date);
}

// 16px inputs: anything smaller makes iOS Safari zoom the page when a field
// is focused, which is the main "content looks odd" culprit on phones.
export const inputClass =
  "w-full rounded-md border border-black/20 px-3.5 py-2.5 text-[16px] outline-none focus:border-(--brand-forest-deep) bg-white";
export const labelClass =
  "block text-[13.5px] font-medium text-(--brand-forest-deep)/70 mb-1.5";

// --- Jobs -------------------------------------------------------------------

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  scheduled: "Scheduled",
  done: "Done",
  skipped: "Skipped",
  cancelled: "Cancelled",
};

export const JOB_STATUS_BADGE_CLASSES: Record<JobStatus, string> = {
  scheduled: "bg-sky-100 text-sky-900",
  done: "bg-emerald-100 text-emerald-900",
  skipped: "bg-(--ww-amber)/20 text-(--ww-amber-deep)",
  cancelled: "bg-black/5 text-(--brand-forest-deep)/70",
};

// --- Tags -------------------------------------------------------------------
// Written out in full rather than composed, so Tailwind's scanner sees every
// class it has to emit.

export const TAG_COLOR_CLASSES: Record<TagColor, string> = {
  slate: "bg-black/6 text-(--brand-forest-deep)/75 ring-black/10",
  green: "bg-emerald-100 text-emerald-900 ring-emerald-600/20",
  amber: "bg-amber-100 text-amber-900 ring-amber-600/20",
  sky: "bg-sky-100 text-sky-900 ring-sky-600/20",
  violet: "bg-violet-100 text-violet-900 ring-violet-600/20",
  rose: "bg-rose-100 text-rose-900 ring-rose-600/20",
};

// --- Dates and money --------------------------------------------------------

const dayFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "Europe/London",
});

const monthFormat = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  year: "numeric",
  timeZone: "Europe/London",
});

/** A date-only "YYYY-MM-DD" as "Tue 14 Oct". Noon UTC dodges any zone slip. */
export function formatDay(date: string): string {
  if (!date) return "-";
  const at = new Date(`${date}T12:00:00Z`);
  return Number.isNaN(at.getTime()) ? date : dayFormat.format(at);
}

/** "2026-03" as "Mar 2026", for the revenue bars. */
export function formatMonth(month: string): string {
  const at = new Date(`${month}-01T12:00:00Z`);
  return Number.isNaN(at.getTime()) ? month : monthFormat.format(at);
}

/**
 * "Today" / "Tomorrow" / "3 days overdue" against a reference day, for lists
 * where the exact date matters less than whether it has slipped. `todayIso`
 * is passed in rather than read here so a server-rendered list and the value
 * the query filtered on can never disagree.
 */
export function relativeDay(date: string, todayIso: string): string {
  if (!date) return "";
  const days = Math.round(
    (Date.parse(`${date}T12:00:00Z`) - Date.parse(`${todayIso}T12:00:00Z`)) / 86_400_000,
  );
  if (Number.isNaN(days)) return "";
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  if (days < 0) return `${-days} days ago`;
  if (days < 14) return `In ${days} days`;
  return "";
}

/** Whole pounds, the unit every price in this business is quoted in. */
export function money(pounds: number): string {
  return `£${Math.round(pounds).toLocaleString("en-GB")}`;
}

/**
 * Build a list-page URL from the current filters plus an override. Empty,
 * null and default values are dropped so the common view stays at a bare
 * `/admin/customers` rather than accumulating `?status=&q=&page=1`.
 */
export function buildHref(
  path: string,
  params: Record<string, string | number | undefined | null>,
  overrides: Record<string, string | number | undefined | null> = {},
): string {
  const merged = { ...params, ...overrides };
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(merged)) {
    if (value === undefined || value === null || value === "") continue;
    if (key === "page" && Number(value) <= 1) continue;
    qs.set(key, String(value));
  }
  const str = qs.toString();
  return str ? `${path}?${str}` : path;
}
