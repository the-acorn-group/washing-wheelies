import type { CustomerPlan } from "@/lib/crm-types";

/** Where a plan picked on /book leads: Packed Day's form, with both handed over. */
export function startHref(postcode: string, plan: CustomerPlan) {
  return `/book/start?${new URLSearchParams({ postcode, plan }).toString()}`;
}
