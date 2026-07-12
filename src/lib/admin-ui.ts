import type { ActivityType, CustomerStatus } from "./crm";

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
