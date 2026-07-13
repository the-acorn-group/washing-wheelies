import type { ActivityType, CustomerStatus } from "./crm-types";

// Shared by server and client components — keep this module free of any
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
