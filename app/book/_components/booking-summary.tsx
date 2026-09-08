import { chargeableBins, priceForBins, type BinCounts } from "@/lib/site";
import { binsSummary, summaryNote, type BookingPlan } from "@/lib/booking-state";
import { PLAN_LABELS } from "@/lib/crm-types";

// The running "here's what you're buying" panel, carried from the bins step
// onwards so the price is never a surprise at the end.
//
// Purely presentational and free of server-only imports, so the bins step's
// client component can re-render it from local state as the steppers move.
// Both sides call the same pricing helpers the submit action does, so the
// number on screen can't drift from the number we charge.
export function BookingSummary({
  plan,
  postcode,
  counts,
  className = "",
}: {
  plan: BookingPlan;
  postcode: string;
  counts: BinCounts;
  className?: string;
}) {
  const total = priceForBins(plan, chargeableBins(plan, counts));
  const hasBins = counts.general + counts.recycling + counts.garden + counts.food > 0;
  const note = summaryNote(plan, counts);

  return (
    <div className={`rounded-md border border-black/10 bg-(--brand-cream-soft) p-4 ${className}`}>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[13px] font-medium uppercase tracking-wider text-(--brand-forest-deep)/60">
          Your booking
        </p>
        {postcode && (
          <p className="text-[12.5px] font-medium tabular-nums text-(--brand-forest-deep)/55">
            {postcode}
          </p>
        )}
      </div>

      <dl className="mt-3 space-y-2 text-[14px]">
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-(--brand-forest-deep)/60">Plan</dt>
          <dd className="font-medium text-(--brand-forest-deep) text-right">{PLAN_LABELS[plan]}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-(--brand-forest-deep)/60">Bins</dt>
          <dd className="font-medium text-(--brand-forest-deep) text-right">
            {hasBins ? binsSummary(counts) : "None yet"}
          </dd>
        </div>
      </dl>

      <div className="mt-3 pt-3 border-t border-black/10 flex items-baseline justify-between gap-3">
        <span className="text-[14px] text-(--brand-forest-deep)/70">Total per visit</span>
        <span
          aria-live="polite"
          className="text-[1.5rem] font-semibold leading-none text-(--brand-forest-deep) tabular-nums"
        >
          {total > 0 ? `£${total}` : "-"}
        </span>
      </div>

      {note && <p className="mt-2 text-[12.5px] font-medium text-(--ww-amber-deep)">{note}</p>}
    </div>
  );
}
