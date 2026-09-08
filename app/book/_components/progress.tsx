import Link from "next/link";
import { BOOKING_STEPS } from "@/lib/booking-steps";

// Booking progress. Two renderings of the same list: a labelled stepper from
// `sm` up, and the compact "Step 2 of 4" bar on phones, where four labels
// would either wrap or truncate to nothing useful.
//
// Steps already completed link back. That's safe because the draft holds the
// state, so returning to a step re-renders it with the answers already in it;
// steps ahead are not links, since their page would only bounce back here.
const HREFS = ["/book", "/book/bins", "/book/when", "/book/details"];

export function Progress({ current }: { current: number }) {
  const pct = Math.round((current / BOOKING_STEPS.length) * 100);
  const steps = BOOKING_STEPS.map((label, i) => ({
    label,
    n: i + 1,
    href: HREFS[i],
    done: i + 1 < current,
    active: i + 1 === current,
  }));

  return (
    <nav aria-label="Booking progress" className="border-b border-black/10 bg-(--brand-cream-soft)">
      <div className="mx-auto max-w-3xl px-5 py-3.5">
        {/* Phones: counter + bar */}
        <div className="sm:hidden">
          <div className="flex items-center justify-between text-[13px] text-(--brand-forest-deep)/65">
            <span className="font-medium">
              Step {current} of {BOOKING_STEPS.length}
              <span className="text-(--brand-forest-deep)/45">
                {" · "}
                {BOOKING_STEPS[current - 1]}
              </span>
            </span>
            <span className="tabular-nums">{pct}%</span>
          </div>
          <div className="mt-2 h-1 rounded-full bg-black/5 overflow-hidden">
            <div
              className="h-full bg-(--brand-forest-deep) transition-[width] duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* sm and up: labelled stepper */}
        <ol className="hidden sm:flex sm:items-center">
          {steps.map((step) => (
            <li
              key={step.n}
              className={`flex items-center gap-2.5 min-w-0 ${
                step.n < BOOKING_STEPS.length ? "flex-1" : ""
              }`}
            >
              {step.done ? (
                <Link
                  href={step.href}
                  className="group flex items-center gap-2.5 min-w-0 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-(--brand-forest-deep)/40"
                >
                  <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-(--brand-forest-deep) text-white transition-colors group-hover:bg-black">
                    <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden>
                      <path
                        d="M3 8.5l3 3 7-7"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span className="sr-only">Completed:</span>
                  </span>
                  <span className="truncate text-[13.5px] font-medium text-(--brand-forest-deep)/75 group-hover:text-(--brand-forest-deep)">
                    {step.label}
                  </span>
                </Link>
              ) : (
                <span
                  aria-current={step.active ? "step" : undefined}
                  className="flex items-center gap-2.5 min-w-0"
                >
                  <span
                    className={`inline-flex size-6 shrink-0 items-center justify-center rounded-full text-[12.5px] font-medium tabular-nums ${
                      step.active
                        ? "bg-(--brand-forest-deep) text-white"
                        : "border border-black/15 bg-white text-(--brand-forest-deep)/45"
                    }`}
                  >
                    {step.n}
                  </span>
                  <span
                    className={`truncate text-[13.5px] ${
                      step.active
                        ? "font-medium text-(--brand-forest-deep)"
                        : "text-(--brand-forest-deep)/45"
                    }`}
                  >
                    {step.label}
                  </span>
                </span>
              )}

              {step.n < BOOKING_STEPS.length && (
                <span
                  aria-hidden
                  className={`mx-2 h-px flex-1 min-w-4 ${
                    step.done ? "bg-(--brand-forest-deep)/35" : "bg-black/10"
                  }`}
                />
              )}
            </li>
          ))}
        </ol>
      </div>
    </nav>
  );
}
