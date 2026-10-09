import Link from "next/link";
import type { Metadata } from "next";
import { site } from "@/lib/site";
import { SiteHeader } from "../_components/site-header";
import { SiteFooter } from "../_components/site-footer";
import { Reassurance } from "./_components/reassurance";
import { checkCoverage } from "@/lib/postcode";
import { WaitlistForm } from "./_components/waitlist-form";
import { startHref } from "./start/href";

// The booking pages are transactional, never a landing page.
export const metadata: Metadata = {
  title: "Book a clean",
  robots: { index: false, follow: false },
};

// Step one: is the postcode on a route, and does the regular round run there?
// Packed Day's form can't know which councils get the round, so that is
// decided here, and picking a plan hands the postcode and the plan to the
// form on /book/start. The postcode stays in the query string because every
// marketing page links in that way.
type Search = { postcode?: string };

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

export default async function BookPostcode({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;
  const raw = (params.postcode ?? "").trim();
  const coverage = raw ? await checkCoverage(raw) : null;
  const postcodeForForm = coverage && coverage.kind !== "invalid" ? coverage.postcode : raw;

  return (
    <div className="bg-white text-(--brand-forest-deep)">
      <SiteHeader />
      <main>

      {/* One soft green ground from the heading down to the trust lines, with
          white cards lifted on it, as on /book/start. */}
      <section className="bg-(--brand-cream-soft)">
        <div className="mx-auto max-w-3xl px-5 pt-14 pb-14 md:pt-20 md:pb-20">
          <p className="text-[13px] font-medium uppercase tracking-wider text-(--brand-forest-deep)/70">
            Book a clean
          </p>
          <h1 className="mt-3 text-[2.2rem] md:text-[3rem] leading-[1.05] font-semibold tracking-tight">
            Let&rsquo;s check your postcode
          </h1>
          <p className="mt-4 text-[1.05rem] md:text-[1.15rem] leading-relaxed text-(--brand-forest-deep)/75 max-w-xl">
            We&rsquo;ll confirm you&rsquo;re on a route, then get you a price in under a minute.
            No card needed.
          </p>

        <div className="mt-8">

        {coverage?.kind === "covered" && coverage.monthly && (
          <div className="mt-6 rounded-md border border-(--brand-forest-deep)/15 bg-white p-4 shadow-sm">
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
              <Link
                href={startHref(coverage.postcode, "monthly")}
                className="inline-flex rounded-md bg-(--brand-forest-deep) text-white px-5 py-2.5 text-[14px] font-medium hover:bg-black"
              >
                Regular clean, every 4 weeks <span aria-hidden>→</span>
              </Link>
              <Link
                href={startHref(coverage.postcode, "one-off")}
                className="inline-flex rounded-md border border-(--brand-forest-deep)/30 px-5 py-2.5 text-[14px] font-medium text-(--brand-forest-deep) hover:border-(--brand-forest-deep)"
              >
                Just a one-off clean
              </Link>
            </div>
          </div>
        )}

        {coverage?.kind === "covered" && !coverage.monthly && (
          <div className="mt-6 rounded-md border border-(--brand-forest-deep)/15 bg-white p-4 shadow-sm">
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
            <div className="mt-4">
              <Link
                href={startHref(coverage.postcode, "one-off")}
                className="inline-flex rounded-md bg-(--brand-forest-deep) text-white px-5 py-2.5 text-[14px] font-medium hover:bg-black"
              >
                Book a one-off clean <span aria-hidden>→</span>
              </Link>
            </div>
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
          <p className="mt-2.5 text-[13.5px] text-(--brand-forest-deep)/70">
            Prefer to talk? Call us on{" "}
            <a href={site.phoneHref} className="underline">
              {site.phone}
            </a>
            .
          </p>
        </form>
        </div>
        </div>
      </section>

      <Reassurance />
      </main>
      <SiteFooter />
    </div>
  );
}
