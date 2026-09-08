import Link from "next/link";
import { resumeStep, type DraftState } from "@/lib/booking-session";

// Compact inline resume card for the top of /book step 1. Server-rendered from
// the visitor's draft, it sits above the still-usable postcode form rather
// than replacing it, so a returning visitor can resume or just start over.
export function ResumeCard({ state }: { state: DraftState }) {
  const { href, label } = resumeStep(state);

  return (
    <div className="rounded-lg border border-(--brand-forest-deep)/15 bg-(--brand-cream-soft) p-5">
      <p className="text-[12px] font-medium uppercase tracking-wider text-(--ww-amber-deep)">
        Welcome back
      </p>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-[16px] font-semibold text-(--brand-forest-deep)">
            Continue your booking{state.postcode ? ` for ${state.postcode}` : ""}
          </p>
          <p className="mt-0.5 text-[13.5px] text-(--brand-forest-deep)/70">
            You got as far as &ldquo;{label}&rdquo;.
          </p>
        </div>
        <Link
          href={href}
          className="shrink-0 inline-flex justify-center rounded-md bg-(--brand-forest-deep) text-white px-5 py-2.5 text-[14px] font-medium hover:bg-black"
        >
          Resume <span aria-hidden>→</span>
        </Link>
      </div>
    </div>
  );
}
