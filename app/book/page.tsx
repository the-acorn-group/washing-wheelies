import { site } from "@/lib/site";
import { checkCoverage } from "@/lib/postcode";
import { readDraft } from "@/lib/booking-session";
import { Progress } from "./_components/progress";
import { ResumeCard } from "./_components/resume-card";
import { WaitlistForm } from "./_components/waitlist-form";
import { startBooking } from "./actions";

export const metadata = { title: "Book a clean" };

// Picking a plan seeds the draft and moves to step 2. Everything after this
// page keeps its state in that draft, so the URLs stay clean; only the
// postcode lookup below stays in the query string, because it's a search
// rather than accumulated booking state and every marketing page links in
// that way.
type Search = { postcode?: string; new?: string; conflict?: string };

const outlineButton =
  "rounded-md border border-(--brand-forest-deep)/30 px-4 py-2.5 text-[14px] font-medium text-(--brand-forest-deep) hover:border-(--brand-forest-deep) disabled:opacity-60 disabled:cursor-not-allowed transition-opacity";
const solidButton =
  "rounded-md bg-(--brand-forest-deep) text-white px-4 py-2.5 text-[14px] font-medium hover:bg-black disabled:opacity-60 disabled:cursor-not-allowed transition-opacity";

function Tick({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden>
      <path
        d="M3 8.5l3 3 7-7"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default async function BookStart({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;
  const raw = (params.postcode ?? "").trim();
  const coverage = raw ? await checkCoverage(raw) : null;
  const postcodeForForm = coverage && coverage.kind !== "invalid" ? coverage.postcode : raw;

  // Lead with the resume card when there's a live draft, unless they asked to
  // start fresh (?new=1) or are checking a different postcode.
  const draft = await readDraft();
  const started = draft && draft.state.postcode && !draft.state.completed;
  const resumeDraft =
    started && params.new !== "1" && (!raw || coverage?.postcode === draft.state.postcode)
      ? draft.state
      : null;

  return (
    <>
      <Progress current={1} />
      <main className="flex-1">
        <div className="mx-auto max-w-xl px-5 py-12 md:py-16">
          {params.conflict === "1" && (
            <p className="mb-6 rounded-md border border-(--ww-amber-deep)/30 bg-(--ww-amber)/10 px-4 py-3 text-[14.5px] text-(--brand-forest-deep)">
              It looks like you had this booking open in more than one tab, so we stopped before
              mixing the two up. Only the most recent one is kept, pick up below, or start again.
            </p>
          )}

          {resumeDraft && <ResumeCard state={resumeDraft} />}

          {resumeDraft ? (
            <div className="my-7 flex items-center gap-3 text-[12.5px] uppercase tracking-wider text-(--brand-forest-deep)/45">
              <span className="h-px flex-1 bg-black/10" />
              or start a new booking
              <span className="h-px flex-1 bg-black/10" />
            </div>
          ) : (
            <>
              <h1 className="text-[1.9rem] md:text-[2.3rem] leading-tight font-semibold tracking-tight">
                Let&rsquo;s check your postcode
              </h1>
              <p className="mt-3 text-[16px] text-(--brand-forest-deep)/75">
                We&rsquo;ll confirm you&rsquo;re on a route, then get you a price in under a minute.
                No card needed.
              </p>
            </>
          )}

          {coverage?.kind === "covered" && coverage.monthly && (
            <div className="mt-6 rounded-md border border-(--brand-forest-deep)/20 bg-(--brand-cream-soft) p-4">
              <p className="flex items-center gap-2 text-[15px] font-medium text-(--brand-forest-deep)">
                <Tick />
                Great news, we cover {coverage.postcode}
                {coverage.district ? ` in ${coverage.district}` : ""}.
              </p>
              <p className="mt-1.5 text-[14px] text-(--brand-forest-deep)/70">
                You&rsquo;re on our regular round, so you can have us every 4 weeks or just the once.
                We&rsquo;ll match you to your collection day before the first clean.
                {coverage.councilUrl && coverage.district ? (
                  <>
                    {" "}
                    You can also{" "}
                    <a
                      href={coverage.councilUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="underline hover:text-(--brand-forest-deep)"
                    >
                      check it now on the {coverage.district} council site →
                    </a>
                  </>
                ) : null}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <form action={startBooking}>
                  <input type="hidden" name="postcode" value={coverage.postcode} />
                  <input type="hidden" name="plan" value="monthly" />
                  <button
                    type="submit"
                    className="inline-flex rounded-md bg-(--brand-forest-deep) text-white px-5 py-2.5 text-[14px] font-medium hover:bg-black"
                  >
                    Regular clean, every 4 weeks <span aria-hidden>→</span>
                  </button>
                </form>
                <form action={startBooking}>
                  <input type="hidden" name="postcode" value={coverage.postcode} />
                  <input type="hidden" name="plan" value="one-off" />
                  <button
                    type="submit"
                    className="inline-flex rounded-md border border-(--brand-forest-deep)/30 px-5 py-2.5 text-[14px] font-medium text-(--brand-forest-deep) hover:border-(--brand-forest-deep)"
                  >
                    Just a one-off clean
                  </button>
                </form>
              </div>
            </div>
          )}

          {coverage?.kind === "covered" && !coverage.monthly && (
            <div className="mt-6 rounded-md border border-(--brand-forest-deep)/20 bg-(--brand-cream-soft) p-4">
              <p className="flex items-center gap-2 text-[15px] font-medium text-(--brand-forest-deep)">
                <Tick />
                We can do a one-off clean at {coverage.postcode}
                {coverage.district ? ` in ${coverage.district}` : ""}.
              </p>
              <p className="mt-1.5 text-[14px] text-(--brand-forest-deep)/70">
                Our regular every-4-weeks round covers {site.monthlyAreaLabel} for now, so around you
                it&rsquo;s one-off cleans, £10 for one bin, £15 for two, £25 for three or £30 for
                four, all done at the same time on your collection day.
              </p>
              <form action={startBooking} className="mt-4">
                <input type="hidden" name="postcode" value={coverage.postcode} />
                <input type="hidden" name="plan" value="one-off" />
                <button
                  type="submit"
                  className="inline-flex rounded-md bg-(--brand-forest-deep) text-white px-5 py-2.5 text-[14px] font-medium hover:bg-black"
                >
                  Book a one-off clean <span aria-hidden>→</span>
                </button>
              </form>
              <div className="mt-4 border-t border-(--brand-forest-deep)/10 pt-4">
                <p className="text-[14px] text-(--brand-forest-deep)/70">
                  Want us every 4 weeks? Leave your email and we&rsquo;ll tell you the day the
                  regular round reaches {coverage.district || "your area"}.
                </p>
                <WaitlistForm postcode={coverage.postcode} buttonClass={outlineButton} />
              </div>
            </div>
          )}

          {coverage?.kind === "uncovered" && (
            <div className="mt-6 rounded-md border border-(--ww-amber-deep)/30 bg-white p-4">
              <p className="text-[15px] font-medium text-(--brand-forest-deep)">
                We don&rsquo;t cover {coverage.postcode}
                {coverage.district ? ` (${coverage.district})` : ""} yet.
              </p>
              <p className="mt-1.5 text-[14px] text-(--brand-forest-deep)/70">
                We&rsquo;re in Berkshire, Hampshire and Surrey today. Leave your email below and
                we&rsquo;ll tell you the day we open a route near you.
              </p>
              <WaitlistForm postcode={coverage.postcode} buttonClass={solidButton} />
            </div>
          )}

          {coverage?.kind === "invalid" && (
            <div className="mt-6 rounded-md border border-black/15 bg-white p-4">
              <p className="text-[15px] font-medium text-(--brand-forest-deep)">
                We couldn&rsquo;t find {coverage.postcode}.
              </p>
              <p className="mt-1.5 text-[14px] text-(--brand-forest-deep)/70">
                Mind double-checking the postcode below? It should look like RG4 7AA or GU9 7XX.
              </p>
            </div>
          )}

          <form action="/book" method="get" className="mt-7">
            <label
              htmlFor="postcode"
              className="block text-[14px] font-medium text-(--brand-forest-deep)/70 mb-2"
            >
              {coverage?.kind === "covered" ? "Try a different postcode" : "Your postcode"}
            </label>
            <div className="flex shadow-sm">
              <input
                id="postcode"
                name="postcode"
                defaultValue={postcodeForForm}
                placeholder="e.g. RG4 7AA"
                autoComplete="postal-code"
                spellCheck={false}
                required
                className="flex-1 border border-black/20 rounded-l-md px-3.5 py-3.5 text-[16px] outline-none focus:border-(--brand-forest-deep) bg-white"
              />
              <button
                type="submit"
                className="rounded-r-md bg-(--brand-forest-deep) text-white px-6 py-3.5 text-[15px] font-medium hover:bg-black"
              >
                Check <span aria-hidden>→</span>
              </button>
            </div>
            <p className="mt-2.5 text-[13.5px] text-(--brand-forest-deep)/55">
              Prefer to talk? Call us on{" "}
              <a href={site.phoneHref} className="underline">
                {site.phone}
              </a>
              .
            </p>
          </form>
        </div>
      </main>
    </>
  );
}
