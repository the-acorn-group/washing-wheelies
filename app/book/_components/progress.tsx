export const BOOKING_STEPS = ["Postcode", "Your bins", "Plan", "Details"] as const;

export function Progress({ current }: { current: number }) {
  const pct = Math.round((current / BOOKING_STEPS.length) * 100);
  return (
    <div className="border-b border-black/10 bg-[var(--brand-cream-soft)]">
      <div className="mx-auto max-w-3xl px-5 py-4">
        <div className="flex items-center justify-between text-[13px] text-[var(--brand-forest-deep)]/65">
          <span className="font-medium">
            Step {current} of {BOOKING_STEPS.length}
            <span className="text-[var(--brand-forest-deep)]/45">
              {" · "}
              {BOOKING_STEPS[current - 1]}
            </span>
          </span>
          <span>{pct}%</span>
        </div>
        <div className="mt-2 h-1 rounded-full bg-black/5 overflow-hidden">
          <div
            className="h-full bg-[var(--brand-forest-deep)] transition-[width] duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </div>
  );
}
