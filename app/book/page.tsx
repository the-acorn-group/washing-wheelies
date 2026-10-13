import type { Metadata } from "next";
import { PackedBooking } from "@packedday/booking";
import { loadBookingPage } from "@packedday/booking/server";
import "@packedday/booking/styles.css";
import { site } from "@/lib/site";
import { SiteHeader } from "../_components/site-header";
import { SiteFooter } from "../_components/site-footer";
import { Reassurance } from "./_components/reassurance";

/**
 * Washing Wheelies' booking form from Packed Day, drawn here as part of the
 * page (@packedday/booking). The bins, prices, when-to-come questions, hours,
 * wording and where we go are all edited in Packed Day: the bins and prices on
 * Settings → Booking page, and the areas on Settings → Where you work, which
 * is also where the regular round's councils are kept. Each is read from it
 * for each visit, so a change published there is live here at once. A booking
 * goes from the browser straight to Packed Day, which puts it on the schedule,
 * alerts the business and sends the customer a receipt.
 *
 * The form asks the postcode first and decides: anyone outside our areas is
 * told so straight away, and the regular round is only offered where it runs.
 * This page makes no check of its own, so the two can never disagree. Every
 * marketing page's postcode box links here with ?postcode=, which fills in
 * that first question.
 *
 * Read per request rather than built once: what is open changes by the
 * minute, and the postcode is in the address.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Book a clean",
  robots: { index: false, follow: false },
};

const PACKED_DAY = process.env.NEXT_PUBLIC_PACKED_DAY_URL || "https://www.packed.day";
const SLUG = process.env.PACKED_DAY_SLUG || "washing-wheelies";

/**
 * The form fills a question from its link name in Packed Day: `postcode` is
 * its postcode question (which also becomes the booking's postcode), `plan`
 * the how-often choice (`monthly` or `one-off`, which the form drops where
 * the round doesn't run) and `bins` the count of each bin. If those link
 * names are changed in Packed Day, change them here too.
 */
const DEFAULT_BINS = "general:1,recycling:1";
const PLANS = ["monthly", "one-off"];

type Search = { postcode?: string | string[]; plan?: string | string[] };

export default async function Book({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const postcode = typeof params.postcode === "string" ? params.postcode.trim().toUpperCase().slice(0, 12) : "";
  const plan = typeof params.plan === "string" && PLANS.includes(params.plan) ? params.plan : "";

  const config = await loadBookingPage(SLUG, { origin: PACKED_DAY });
  const link: Record<string, string> = { bins: DEFAULT_BINS };
  if (postcode) link.postcode = postcode;
  if (plan) link.plan = plan;

  return (
    <div className="bg-white text-(--brand-forest-deep)">
      <SiteHeader />
      <main>

      {/* One soft green ground from the heading down to the trust lines, with
          the form's white cards lifted on it. */}
      <section className="bg-(--brand-cream-soft)">
        <div className="mx-auto max-w-5xl px-5 pt-12 pb-14 md:pt-16 md:pb-20">
          <p className="text-[13px] font-medium uppercase tracking-wider text-(--brand-forest-deep)/70">
            Book a clean
          </p>
          <h1 className="mt-3 text-[2.2rem] md:text-[3rem] leading-[1.05] font-semibold tracking-tight">
            Your bins and your clean day
          </h1>
          <p className="mt-4 text-[1.05rem] md:text-[1.15rem] leading-relaxed text-(--brand-forest-deep)/75 max-w-xl">
            Check your postcode, pick your bins and a day. A couple of quick steps, and no card needed today.
          </p>

        <div className="mt-8">
          {config ? (
            <PackedBooking config={config} link={link} origin={PACKED_DAY} />
          ) : (
            // Packed Day could not be reached: the phone always can.
            <div className="rounded-md border border-(--brand-forest-deep)/15 bg-white p-6 text-center shadow-sm">
              <p className="text-[16px] font-medium text-(--brand-forest-deep)">
                Online booking is having a moment.
              </p>
              <p className="mt-2 text-[14.5px] text-(--brand-forest-deep)/75">
                Call us on{" "}
                <a href={site.phoneHref} className="font-medium underline">
                  {site.phone}
                </a>{" "}
                and we&rsquo;ll book you in.
              </p>
            </div>
          )}
        </div>
        </div>
      </section>

      <Reassurance />
      </main>
      <SiteFooter />
    </div>
  );
}
