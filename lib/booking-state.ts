// Small shared helpers for the booking flow: the pieces both a step page and
// its action need to agree on. The flow's actual state lives in a draft row,
// see lib/booking-session.ts.
import { chargeableBins, site, type BinCounts } from "./site";

export type BookingPlan = "monthly" | "one-off";

export type BinTotals = BinCounts;

export function clampInt(value: string | null | undefined, max = 4): number {
  const n = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(max, n);
}

/** Earliest selectable custom date: tomorrow, in YYYY-MM-DD. */
export function tomorrowIso(): string {
  return new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/**
 * The one contextual line under the running total. Lives here because the
 * booking summary renders on the server (step 3) and in the browser as the
 * bin steppers move (step 2). Both must say the same thing.
 */
export function summaryNote(plan: BookingPlan, counts: BinCounts): string | null {
  if (plan === "one-off") {
    return chargeableBins(plan, counts) > 0 ? "All bins cleaned in the same visit." : null;
  }
  if (chargeableBins(plan, counts) < site.pricing.monthly.minBins) {
    return `The regular round starts at ${site.pricing.monthly.minBins} bins. Your food caddy is washed free, so it doesn't count towards them.`;
  }
  return counts.food > 0 ? "Food caddy wash included free." : null;
}

export function binsSummary(counts: BinTotals): string {
  return (
    [
      counts.general && `${counts.general} general`,
      counts.recycling && `${counts.recycling} recycling`,
      counts.garden && `${counts.garden} garden`,
      counts.food && `${counts.food} food`,
    ]
      .filter(Boolean)
      .join(", ") || "your bins"
  );
}
