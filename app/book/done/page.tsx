import Link from "next/link";
import { ClearProgress } from "../_components/booking-draft";
import { site, chargeableBins, priceForBins } from "@/lib/site";
import { PLAN_LABELS, type CustomerPlan } from "@/lib/crm-types";

function clampInt(value: string | undefined, max = 4) {
  const n = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(max, n);
}

export default async function BookDone({
  searchParams,
}: {
  searchParams: Promise<{
    ref?: string;
    postcode?: string;
    plan?: string;
    general?: string;
    recycling?: string;
    garden?: string;
    food?: string;
    firstName?: string;
    when?: string;
  }>;
}) {
  const params = await searchParams;
  const ref = params.ref ?? "WW-XXXXXX";
  const postcode = (params.postcode ?? "").trim();
  const plan: CustomerPlan = params.plan === "one-off" ? "one-off" : "monthly";
  const counts = {
    general: clampInt(params.general),
    recycling: clampInt(params.recycling),
    garden: clampInt(params.garden),
    food: clampInt(params.food),
  };
  const totalBins = counts.general + counts.recycling + counts.garden + counts.food;
  const total = priceForBins(plan, chargeableBins(plan, counts));
  const firstName = (params.firstName ?? "").trim();
  const when = (params.when ?? "").trim();

  const binSummary =
    [
      counts.general && `${counts.general} general`,
      counts.recycling && `${counts.recycling} recycling`,
      counts.garden && `${counts.garden} garden`,
      counts.food && `${counts.food} food`,
    ]
      .filter(Boolean)
      .join(", ") || "-";

  return (
    <main className="flex-1">
      <ClearProgress />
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
          {firstName ? `Thanks, ${firstName}.` : "Thanks."}
        </h1>
        <p className="mt-3 text-[16px] text-(--brand-forest-deep)/75">
          We&rsquo;ve got your request.{" "}
          {when
            ? "We'll confirm your clean by email, usually within a few hours."
            : "We'll confirm by email once we've matched your address to a council collection day, usually within a few hours."}{" "}
          Quote ref{" "}
          <span className="font-medium text-(--brand-forest-deep) tabular-nums">{ref}</span>{" "}
          if you need to call us in the meantime.
        </p>

        <div className="mt-7 rounded-md border border-black/10 bg-(--brand-cream-soft) p-5">
          <dl className="space-y-3 text-[14.5px]">
            <Row label="Reference" value={ref} />
            <Row label="Postcode" value={postcode || "-"} />
            <Row label="Bins" value={binSummary} />
            <Row label="Plan" value={PLAN_LABELS[plan]} />
            {when && (
              <Row
                label={plan === "monthly" ? "Collection day" : "Clean day"}
                value={when}
              />
            )}
            <Row
              label="Total per visit"
              value={totalBins > 0 ? `£${total}` : "-"}
            />
          </dl>
        </div>

        <section className="mt-8">
          <h2 className="font-semibold text-[17px] text-(--brand-forest-deep)">
            What happens next
          </h2>
          <ol className="mt-3 space-y-2.5 text-[15px] text-(--brand-forest-deep)/80 list-decimal pl-5">
            <li>
              {when
                ? "We'll double-check your address against the council's collection routes and email you to confirm your slot, usually within a few hours."
                : "We'll check your address against the council's collection routes and email you to confirm your slot, usually within a few hours."}
            </li>
            <li>
              Once confirmed, we come round on collection day, hot pressure-wash your bins inside and out,
              and pop them back on your drive.
            </li>
            <li>
              You&rsquo;ll get a text the morning of every clean, and a receipt straight after.
            </li>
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

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-(--brand-forest-deep)/60">{label}</dt>
      <dd className="font-medium text-(--brand-forest-deep) text-right tabular-nums">
        {value}
      </dd>
    </div>
  );
}
