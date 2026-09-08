import Link from "next/link";
import { redirect } from "next/navigation";
import { site, chargeableBins, priceForBins } from "@/lib/site";
import { PLAN_LABELS } from "@/lib/crm-types";
import { binsSummary } from "@/lib/booking-state";
import { readDraft } from "@/lib/booking-session";

export const metadata = { title: "Booking pending" };

// The receipt is read from the draft that submitBooking parked it on, so this
// URL needs no parameters. The draft is replaced when they start another
// booking, and swept up by the nightly cron either way.
export default async function BookingDone() {
  const draft = await readDraft();
  const completed = draft?.state.completed;

  if (!draft || !completed) redirect("/book");

  const { plan } = draft.state;
  const counts = {
    general: draft.state.general,
    recycling: draft.state.recycling,
    garden: draft.state.garden,
    food: draft.state.food,
  };

  const totalBins = counts.general + counts.recycling + counts.garden + counts.food;
  const total = priceForBins(plan, chargeableBins(plan, counts));
  const binSummary = totalBins > 0 ? binsSummary(counts) : "-";
  const when = completed.collectionDay;

  const nextSteps = [
    {
      title: "We confirm your slot",
      body: when
        ? "We'll double-check your address against the council's collection routes and email you to confirm, usually within a few hours."
        : "We'll check your address against the council's collection routes and email you to confirm your slot, usually within a few hours.",
    },
    {
      title: "We clean on collection day",
      body: "We come round once the lorry has been, hot pressure-wash your bins inside and out, then pop them back on your drive. You don't need to be home.",
    },
    {
      title: "You hear from us either side",
      body: "A text the morning of every clean, and a receipt straight after.",
    },
  ];

  const rows = [
    { label: "Reference", value: completed.ref },
    { label: "Postcode", value: draft.state.postcode || "-" },
    { label: "Bins", value: binSummary },
    { label: "Plan", value: PLAN_LABELS[plan] },
    ...(when ? [{ label: plan === "monthly" ? "Collection day" : "Clean day", value: when }] : []),
    { label: "Total per visit", value: totalBins > 0 ? `£${total}` : "-" },
  ];

  return (
    <main className="flex-1">
      <div className="mx-auto max-w-xl px-5 py-12 md:py-20">
        <div className="flex items-center gap-3">
          <span className="size-10 rounded-full bg-(--ww-amber)/15 text-(--ww-amber-deep) flex items-center justify-center shrink-0">
            <svg width="20" height="20" viewBox="0 0 16 16" aria-hidden>
              <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path
                d="M8 4.5V8l2.2 2.2"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <p className="text-[13px] font-medium uppercase tracking-wider text-(--ww-amber-deep)">
            Booking pending
          </p>
        </div>

        <h1 className="mt-5 text-[2rem] md:text-[2.4rem] leading-tight font-semibold tracking-tight">
          {completed.firstName ? `Thanks, ${completed.firstName}.` : "Thanks."}
        </h1>
        <p className="mt-3 text-[16px] text-(--brand-forest-deep)/75">
          We&rsquo;ve got your request.{" "}
          {when
            ? "We'll confirm your clean by email, usually within a few hours."
            : "We'll confirm by email once we've matched your address to a council collection day, usually within a few hours."}{" "}
          Quote ref{" "}
          <span className="font-medium text-(--brand-forest-deep) tabular-nums">
            {completed.ref}
          </span>{" "}
          if you need to call us in the meantime.
        </p>

        <div className="mt-7 rounded-md border border-black/10 bg-(--brand-cream-soft) p-5">
          <dl className="space-y-3 text-[14.5px]">
            {rows.map((row) => (
              <div key={row.label} className="flex items-baseline justify-between gap-3">
                <dt className="text-(--brand-forest-deep)/60">{row.label}</dt>
                <dd className="font-medium text-(--brand-forest-deep) text-right tabular-nums">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <section className="mt-9">
          <h2 className="font-semibold text-[17px] text-(--brand-forest-deep)">What happens next</h2>
          <ol className="mt-4 space-y-0">
            {nextSteps.map((step, i) => (
              <li key={step.title} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <span
                    className={`inline-flex size-7 shrink-0 items-center justify-center rounded-full text-[13px] font-medium tabular-nums ${
                      i === 0
                        ? "bg-(--brand-forest-deep) text-white"
                        : "border border-black/15 bg-white text-(--brand-forest-deep)/55"
                    }`}
                  >
                    {i + 1}
                  </span>
                  {i < nextSteps.length - 1 && (
                    <span aria-hidden className="w-px flex-1 bg-black/10" />
                  )}
                </div>
                <div className={`min-w-0 ${i < nextSteps.length - 1 ? "pb-6" : ""}`}>
                  <p className="text-[15.5px] font-medium text-(--brand-forest-deep)">
                    {step.title}
                  </p>
                  <p className="mt-1 text-[15px] leading-relaxed text-(--brand-forest-deep)/75">
                    {step.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <div className="mt-10 flex flex-col sm:flex-row sm:items-center gap-3 text-[14px]">
          <Link
            href="/"
            className="inline-flex rounded-md bg-(--brand-forest-deep) text-white px-5 py-3 text-[15px] font-medium hover:bg-black"
          >
            Back to home
          </Link>
          <p className="text-(--brand-forest-deep)/65">
            Questions?{" "}
            <a href={site.emailHref} className="underline">
              {site.email}
            </a>{" "}
            ·{" "}
            <a href={site.phoneHref} className="underline">
              {site.phone}
            </a>
          </p>
        </div>
      </div>
    </main>
  );
}
