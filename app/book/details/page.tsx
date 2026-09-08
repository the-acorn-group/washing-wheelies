import { redirect } from "next/navigation";
import { site, chargeableBins, priceForBins } from "@/lib/site";
import { PLAN_LABELS } from "@/lib/crm-types";
import { binsSummary } from "@/lib/booking-state";
import { resolveCollectionDay } from "@/lib/booking-day";
import { noDraftDestination, readDraft } from "@/lib/booking-session";
import { Progress } from "../_components/progress";
import { DetailsForm } from "../_components/details-form";

export const metadata = { title: "Your details" };

type Search = { postcode?: string; plan?: string };

export default async function DetailsStep({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;
  const draft = await readDraft();
  if (!draft || !draft.state.postcode) {
    redirect(noDraftDestination(params));
  }

  const { plan } = draft.state;
  const counts = {
    general: draft.state.general,
    recycling: draft.state.recycling,
    garden: draft.state.garden,
    food: draft.state.food,
  };

  // Bounce back to the bins step if a monthly booking is under the two-bin
  // minimum (the free caddy doesn't count).
  if (plan === "monthly" && chargeableBins(plan, counts) < site.pricing.monthly.minBins) {
    redirect("/book/bins?min=1");
  }

  const collectionDay = resolveCollectionDay(
    plan,
    draft.state.when,
    draft.state.binDay,
    draft.state.cleanDate,
  );

  const total = priceForBins(plan, chargeableBins(plan, counts));
  const summary =
    counts.general || counts.recycling || counts.garden || counts.food
      ? binsSummary(counts)
      : "-";

  // One review beside the confirm button. Kept to a single quote: this is the
  // last step, so it's reassurance, not a testimonials page.
  const review = site.reviews[1];

  const rows = [
    { label: "Postcode", value: draft.state.postcode || "-" },
    { label: "Bins", value: summary },
    { label: "Plan", value: PLAN_LABELS[plan] },
    ...(collectionDay
      ? [{ label: plan === "monthly" ? "Collection day" : "Clean day", value: collectionDay }]
      : []),
  ];

  return (
    <>
      <Progress current={4} />
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-5 py-12 md:py-16 grid gap-10 md:grid-cols-5">
          <div className="md:col-span-3">
            <h1 className="text-[1.9rem] md:text-[2.3rem] leading-tight font-semibold tracking-tight">
              Last bit, your details
            </h1>
            <p className="mt-3 text-[16px] text-(--brand-forest-deep)/75">
              We&rsquo;ll send a confirmation with your collection day and a link to manage your
              booking.
            </p>

            <DetailsForm
              draftToken={draft.token}
              postcode={draft.state.postcode}
              address={draft.state.addr}
            />
          </div>

          <aside className="md:col-span-2">
            <div className="md:sticky md:top-6 space-y-4">
              <div className="rounded-md border border-black/10 bg-(--brand-cream-soft) p-5">
                <p className="text-[13px] font-medium uppercase tracking-wider text-(--brand-forest-deep)/60">
                  Your booking
                </p>

                <dl className="mt-4 space-y-3 text-[14.5px]">
                  {rows.map((row) => (
                    <div key={row.label} className="flex items-baseline justify-between gap-3">
                      <dt className="text-(--brand-forest-deep)/60">{row.label}</dt>
                      <dd className="font-medium text-(--brand-forest-deep) text-right">
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-5 pt-5 border-t border-black/10 flex items-baseline justify-between">
                  <span className="text-[14px] text-(--brand-forest-deep)/70">Total per visit</span>
                  <span className="text-[1.6rem] font-semibold text-(--brand-forest-deep) leading-none">
                    £{total}
                  </span>
                </div>

                {plan === "monthly" && counts.food > 0 && (
                  <p className="mt-2 text-[12.5px] font-medium text-(--ww-amber-deep)">
                    Food caddy wash included free.
                  </p>
                )}

                <p className="mt-3 text-[12.5px] text-(--brand-forest-deep)/55">
                  {plan === "one-off"
                    ? "No card needed today. You pay by contactless card on the day of the clean."
                    : "No card needed today. We'll confirm your collection day by email before the first clean."}
                </p>
              </div>

              <figure className="rounded-md border border-black/10 bg-white p-5">
                <div className="text-(--ww-amber-deep) text-[14px]">★★★★★</div>
                <blockquote className="mt-2 text-[14px] leading-relaxed text-(--brand-forest-deep)/85">
                  &ldquo;{review.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-2.5 text-[13px] text-(--brand-forest-deep)/60">
                  {review.author} · via {review.source}
                </figcaption>
              </figure>
            </div>
          </aside>
        </div>
      </main>
    </>
  );
}
