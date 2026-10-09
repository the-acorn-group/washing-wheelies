import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PackedBooking } from "@packedday/booking";
import { loadBookingPage } from "@packedday/booking/server";
import "@packedday/booking/styles.css";
import { site } from "@/lib/site";
import { checkCoverage } from "@/lib/postcode";

/**
 * Step two onwards: Washing Wheelies' booking form from Packed Day, drawn here
 * as part of the page (@packedday/booking). The bins, prices, when-to-come
 * questions, hours and wording are all edited in Packed Day (Settings →
 * Booking page) and read from it for each visit, so a change published there
 * is live here at once. A booking goes from the browser straight to Packed
 * Day, which puts it on the schedule, alerts the business and sends the
 * customer a receipt.
 *
 * Read per request rather than built once: what is open changes by the
 * minute, and the postcode and plan picked on /book are in the address.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Book a clean" };

const PACKED_DAY = process.env.NEXT_PUBLIC_PACKED_DAY_URL || "https://www.packed.day";
const SLUG = process.env.PACKED_DAY_SLUG || "washing-wheelies";

/**
 * The form fills a question from its link name in Packed Day: `postcode` is
 * its postcode question (which also becomes the booking's postcode), `plan`
 * the how-often choice (`monthly` or `one-off`) and `bins` the count of each
 * bin. If those link names are changed in Packed Day, change them here too.
 */
const DEFAULT_BINS = "general:1,recycling:1";

type Search = { postcode?: string | string[]; plan?: string | string[] };

export default async function BookForm({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const raw = typeof params.postcode === "string" ? params.postcode.trim().slice(0, 12) : "";

  // The postcode is checked again here rather than trusted from the link: one
  // we don't cover goes back to the check, and the round is only handed over
  // where it runs. Packed Day's form also only offers the round for KT, TW and
  // GU21-24 (the `monthly` choice's postcodes), so this is belt and braces;
  // keep the two lists in step with MONTHLY_DISTRICTS.
  const coverage = raw ? await checkCoverage(raw) : null;
  if (!coverage || coverage.kind !== "covered") {
    redirect(raw ? `/book?${new URLSearchParams({ postcode: raw }).toString()}` : "/book");
  }
  const plan = params.plan === "monthly" && coverage.monthly ? "monthly" : "one-off";

  const config = await loadBookingPage(SLUG, { origin: PACKED_DAY });
  const link = { plan, postcode: coverage.postcode, bins: DEFAULT_BINS };

  return (
    <main className="flex-1">
      <div className="mx-auto max-w-5xl px-5 py-12 md:py-16">
        <h1 className="text-[1.9rem] md:text-[2.3rem] leading-tight font-semibold tracking-tight">
          Your bins and your clean day
        </h1>
        <p className="mt-3 text-[16px] text-(--brand-forest-deep)/75">
          {plan === "monthly" ? "Regular cleans every 4 weeks" : "A one-off clean"} at{" "}
          {coverage.postcode}. A couple of quick steps, and no card needed today.
        </p>

        <div className="mt-8">
          {config ? (
            <PackedBooking config={config} link={link} origin={PACKED_DAY} />
          ) : (
            // Packed Day could not be reached: the phone always can.
            <div className="rounded-md border border-(--brand-forest-deep)/20 bg-(--brand-cream-soft) p-6 text-center">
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
    </main>
  );
}
