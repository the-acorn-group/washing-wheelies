// The booking flow carries its state in the query string across steps. These
// helpers keep parsing and re-serialising it consistent between the pages.
import { chargeableBins, site, type BinCounts } from "./site";

export type BookingPlan = "monthly" | "one-off";

export type BookingState = {
  postcode: string;
  plan: BookingPlan;
  general: number;
  recycling: number;
  garden: number;
  food: number;
};

export function clampInt(value: string | null | undefined, max = 4): number {
  const n = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(max, n);
}

export function readBookingState(params: URLSearchParams): BookingState {
  return {
    postcode: (params.get("postcode") ?? "").trim(),
    plan: params.get("plan") === "one-off" ? "one-off" : "monthly",
    general: clampInt(params.get("general")),
    recycling: clampInt(params.get("recycling")),
    garden: clampInt(params.get("garden")),
    food: clampInt(params.get("food")),
  };
}

/** Query string for a link that carries the booking state onwards. */
export function stateQuery(
  state: BookingState,
  extra: Record<string, string | undefined> = {},
): string {
  const params = new URLSearchParams({
    postcode: state.postcode,
    plan: state.plan,
    general: String(state.general),
    recycling: String(state.recycling),
    garden: String(state.garden),
    food: String(state.food),
  });
  for (const [key, value] of Object.entries(extra)) {
    if (value) params.set(key, value);
  }
  return params.toString();
}

/** Earliest selectable custom date: tomorrow, in YYYY-MM-DD. */
export function tomorrowIso(): string {
  return new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/**
 * The one contextual line under the running total. Lives here because the
 * booking summary renders it twice: once on the server, then again in the
 * browser as the bin steppers move. Both must say the same thing.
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

export function binsSummary(counts: Omit<BookingState, "postcode" | "plan">): string {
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
