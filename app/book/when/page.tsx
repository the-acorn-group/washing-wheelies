import { Suspense } from "react";
import { redirect } from "next/navigation";
import { site, chargeableBins, priceForBins } from "@/lib/site";
import { checkCoverage } from "@/lib/postcode";
import { binDayLookupSupported } from "@/lib/bin-day";
import { tomorrowIso } from "@/lib/booking-state";
import { lastBookableDay } from "@/lib/booking-day";
import { noDraftDestination, readDraft, updateDraft } from "@/lib/booking-session";
import { Progress } from "../_components/progress";
import { ContinueRow } from "../_components/continue-row";
import { BookingSummary } from "../_components/booking-summary";
import { ManualDayForm } from "../_components/manual-day-form";
import { BinDayPanel } from "../_components/bin-day-panel";
import { QuoteForm } from "../_components/quote-form";
import { saveWhen } from "../actions";

export const metadata = { title: "Clean day" };

// Step 3 of the booking flow: when should the clean happen. State lives in the
// visitor's draft, so this URL carries nothing but the odd transient UI flag.
// The live council lookup streams in behind a <Suspense> boundary rather than
// holding up the page.
type Search = { quoteSent?: string; postcode?: string; plan?: string };

const inputClass =
  "w-full rounded-md border border-black/20 px-3.5 py-3 text-[15px] outline-none focus:border-(--brand-forest-deep) bg-white";

const modeCards = [
  {
    when: "bin-day",
    title: "On my bin collection day",
    body: "We clean right after the council empties your bins.",
  },
  {
    when: "date",
    title: "A date that suits me",
    body: "Handy if your bins have just been emptied.",
  },
];

export default async function WhenStep({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;
  const draft = await readDraft();
  if (!draft || !draft.state.postcode) {
    redirect(noDraftDestination(params));
  }

  const counts = {
    general: draft.state.general,
    recycling: draft.state.recycling,
    garden: draft.state.garden,
    food: draft.state.food,
  };

  // Same guards as the surrounding steps: bounce to step 1 if the postcode
  // isn't in coverage, downgrade to one-off outside the regular round's area,
  // and send monthly bookings under the two-bin minimum back to the bins step.
  let plan = draft.state.plan;
  let councilUrl: string | null = null;
  let district = "";
  let lookupSupported = false;

  const coverage = await checkCoverage(draft.state.postcode);
  if (coverage && coverage.kind !== "covered") {
    redirect(`/book?${new URLSearchParams({ postcode: draft.state.postcode })}`);
  }
  if (coverage && coverage.kind === "covered") {
    if (!coverage.monthly && plan !== "one-off") {
      plan = "one-off";
      await updateDraft({ plan });
    }
    councilUrl = coverage.councilUrl;
    district = coverage.district;
    lookupSupported = binDayLookupSupported(coverage.district);
  }

  if (plan === "monthly" && chargeableBins(plan, counts) < site.pricing.monthly.minBins) {
    redirect("/book/bins?min=1");
  }

  const mode = plan === "one-off" && draft.state.when === "date" ? "date" : "bin-day";
  const total = priceForBins(plan, chargeableBins(plan, counts));
  const minDate = tomorrowIso();
  const quoteSent = params.quoteSent === "1";

  return (
    <>
      <Progress current={3} />
      <main className="flex-1">
        <div className="mx-auto max-w-xl px-5 py-12 md:py-16">
          <h1 className="text-[1.9rem] md:text-[2.3rem] leading-tight font-semibold tracking-tight">
            {plan === "monthly" ? "Which day are your bins emptied?" : "When should we come?"}
          </h1>
          <p className="mt-3 text-[16px] text-(--brand-forest-deep)/75">
            {plan === "monthly"
              ? "The round visits every 4 weeks, right after the council empties your bins, so all we need is your collection day."
              : "Pick your usual bin collection day and we'll clean right after the round, or choose a date that suits you."}
          </p>

          {total > 0 && (
            <BookingSummary
              plan={plan}
              postcode={draft.state.postcode}
              counts={counts}
              className="mt-6"
            />
          )}

          {plan === "one-off" && (
            <div className="mt-7 space-y-3">
              {modeCards.map((card) => {
                const selected = mode === card.when;
                return (
                  <form key={card.when} action={saveWhen}>
                    <input type="hidden" name="draftToken" value={draft.token} />
                    <input type="hidden" name="when" value={card.when} />
                    <button
                      type="submit"
                      className={`w-full text-left flex items-start gap-3 rounded-md border px-4 py-3.5 transition-colors ${
                        selected
                          ? "border-(--brand-forest-deep)/40 bg-(--brand-cream-soft)"
                          : "border-black/10 bg-white hover:border-black/25"
                      }`}
                    >
                      <span
                        aria-hidden
                        className={`mt-0.5 size-4 shrink-0 rounded-full border ${
                          selected ? "border-(--brand-forest-deep) border-[5px]" : "border-black/30"
                        }`}
                      />
                      <span className="min-w-0">
                        <span className="block font-medium text-[15px] text-(--brand-forest-deep)">
                          {card.title}
                        </span>
                        <span className="block text-[13px] text-(--brand-forest-deep)/60">
                          {card.body}
                        </span>
                      </span>
                    </button>
                  </form>
                );
              })}
            </div>
          )}

          <div className={plan === "one-off" ? "mt-5" : "mt-7"}>
            {mode === "date" ? (
              <form action={saveWhen}>
                <input type="hidden" name="draftToken" value={draft.token} />
                <input type="hidden" name="when" value={mode} />
                <label htmlFor="cleanDate" className="sr-only">
                  Pick a date
                </label>
                <input
                  id="cleanDate"
                  name="cleanDate"
                  type="date"
                  required
                  min={minDate}
                  max={lastBookableDay()}
                  defaultValue={draft.state.cleanDate}
                  className={inputClass}
                />
                <p className="mt-1.5 text-[12.5px] text-(--brand-forest-deep)/55">
                  Bins need to be empty on the day. We&rsquo;ll confirm the slot by email.
                </p>
                <ContinueRow />
              </form>
            ) : lookupSupported ? (
              <Suspense
                fallback={
                  <div
                    role="status"
                    className="rounded-md border border-black/10 bg-(--brand-cream-soft) p-5 flex items-center gap-3.5"
                  >
                    <span
                      aria-hidden
                      className="size-5 shrink-0 rounded-full border-2 border-(--brand-forest-deep)/15 border-t-(--brand-forest-deep) animate-spin"
                    />
                    <span className="min-w-0">
                      <span className="block text-[14.5px] font-medium text-(--brand-forest-deep)">
                        Checking with {district}…
                      </span>
                      <span className="block text-[12.5px] text-(--brand-forest-deep)/55 animate-pulse">
                        Looking up the live collection schedule for your address.
                      </span>
                    </span>
                  </div>
                }
              >
                <BinDayPanel
                  postcode={draft.state.postcode}
                  mode={mode}
                  district={district}
                  councilUrl={councilUrl}
                  address={draft.state.addrId}
                  override={draft.state.override}
                  prevDay={draft.state.binDay}
                  token={draft.token}
                />
              </Suspense>
            ) : (
              <ManualDayForm
                token={draft.token}
                mode={mode}
                defaultDay={draft.state.binDay}
                councilUrl={councilUrl}
                councilName={district}
              />
            )}
          </div>

          {total > 0 && (
            <div className="mt-10 rounded-md border border-black/10 bg-(--brand-cream-soft) p-4">
              {quoteSent ? (
                <p className="flex items-center gap-1.5 text-[13.5px] font-medium text-(--ww-amber-deep)">
                  <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden>
                    <path
                      d="M3 8.5l3 3 7-7"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  Quote sent, check your inbox.
                </p>
              ) : (
                <QuoteForm draftToken={draft.token} total={total} />
              )}
            </div>
          )}
        </div>
      </main>
    </>
  );
}
