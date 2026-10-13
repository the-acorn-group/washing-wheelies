import Link from "next/link";
import type { Metadata } from "next";
import { site } from "@/lib/site";
import { SiteHeader } from "../../_components/site-header";
import { SiteFooter } from "../../_components/site-footer";
import { WaitlistForm } from "../_components/waitlist-form";

export const metadata: Metadata = {
  title: "Waitlist",
  robots: { index: false, follow: false },
};

const solidButton =
  "rounded-md bg-(--brand-forest-deep) text-white px-4 py-2.5 text-[14px] font-medium hover:bg-black disabled:opacity-60 disabled:cursor-not-allowed transition-opacity";

/**
 * The waitlist, for a postcode we don't cover yet. Packed Day's booking form
 * links here when it turns someone away (its "link for anyone outside"),
 * handing over the postcode they typed; joining comes back here with their
 * email, which is the thank-you.
 */
export default async function Waitlist({
  searchParams,
}: {
  searchParams: Promise<{ postcode?: string; email?: string }>;
}) {
  const params = await searchParams;
  const postcode = (params.postcode ?? "").trim().toUpperCase().slice(0, 12);
  const email = (params.email ?? "").trim();

  return (
    <div className="bg-white text-(--brand-forest-deep) min-h-screen flex flex-col">
      <SiteHeader />

      <main className="flex-1">
      <div className="mx-auto max-w-xl px-5 py-14 md:py-20">
        <p className="text-[13px] font-medium uppercase tracking-wider text-(--ww-amber-deep)">
          Waitlist
        </p>
        {email ? (
          <>
            <h1 className="mt-3 text-[2rem] md:text-[2.4rem] leading-tight font-semibold tracking-tight">
              You&rsquo;re on the list
            </h1>
            <p className="mt-3 text-[16px] text-(--brand-forest-deep)/75">
              Thanks, {email}. We&rsquo;ll drop you a line the day we open a route near{" "}
              {postcode || "you"}. We promise not to spam. Just one email when we&rsquo;re in your area,
              nothing else.
            </p>
          </>
        ) : (
          <>
            <h1 className="mt-3 text-[2rem] md:text-[2.4rem] leading-tight font-semibold tracking-tight">
              We&rsquo;re not in {postcode || "your area"} yet
            </h1>
            <p className="mt-3 text-[16px] text-(--brand-forest-deep)/75">
              Leave your email and we&rsquo;ll tell you the day we start coming to{" "}
              {postcode || "you"}. Just that one email, nothing else.
            </p>
            <WaitlistForm postcode={postcode} buttonClass={solidButton} />
          </>
        )}

        <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-3 text-[14px]">
          <Link
            href="/"
            className="inline-flex rounded-md bg-(--brand-forest-deep) text-white px-5 py-3 text-[15px] font-medium hover:bg-black"
          >
            Back to home
          </Link>
          <p className="text-(--brand-forest-deep)/65">
            Or write to{" "}
            <a href={site.emailHref} className="underline">
              {site.email}
            </a>
            .
          </p>
        </div>
      </div>
      </main>

      <SiteFooter />
    </div>
  );
}
