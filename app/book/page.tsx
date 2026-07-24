import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { site } from "@/lib/site";
import { sendWaitlistEmail } from "@/lib/email";
import { recordWaitlistSignup } from "@/lib/crm";
import { checkCoverage } from "@/lib/postcode";
import { DRAFT_COOKIE, parseDraft, samePostcode } from "@/lib/booking-draft";
import { sendAdminPush } from "@/lib/push";
import { Progress } from "./_components/progress";
import { ResumeCard } from "./_components/resume-card";
import { SubmitButton } from "../_components/submit-button";

async function joinWaitlist(formData: FormData) {
  "use server";
  const email = String(formData.get("email") ?? "").trim();
  const postcode = String(formData.get("postcode") ?? "").trim();
  const customerId = await recordWaitlistSignup(email, postcode);

  try {
    await sendWaitlistEmail(email, postcode, customerId);
  } catch (err) {
    console.error("[waitlist] email send failed", err);
  }

  await sendAdminPush({
    title: "Waitlist signup",
    body: `${email} · ${postcode || "no postcode"}`,
    url: customerId ? `/admin/customers/${customerId}` : "/admin",
  });
  const qs = new URLSearchParams({ postcode, email });
  redirect(`/book/waitlist?${qs.toString()}`);
}

export default async function BookStep1({
  searchParams,
}: {
  searchParams: Promise<{ postcode?: string; new?: string }>;
}) {
  const params = await searchParams;
  const raw = (params.postcode ?? "").trim();
  const coverage = raw ? await checkCoverage(raw) : null;
  const postcodeForForm =
    coverage && coverage.kind !== "invalid" ? coverage.postcode : raw;

  // Lead with the resume screen when a saved booking exists — unless they asked
  // to start fresh (?new=1) or are checking a different postcode. Read from the
  // cookie so this is decided server-side, with no client-side flash.
  const draft = parseDraft((await cookies()).get(DRAFT_COOKIE)?.value);
  const resumeDraft =
    draft && params.new !== "1" && (!raw || samePostcode(raw, draft.postcode))
      ? draft
      : null;

  return (
    <>
      <Progress current={1} />
      <main className="flex-1">
        <div className="mx-auto max-w-xl px-5 py-12 md:py-16">
          {resumeDraft && <ResumeCard draft={resumeDraft} />}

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
                <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden>
                  <path
                    d="M3 8.5l3 3 7-7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Great news, we cover {coverage.postcode}
                {coverage.district ? ` in ${coverage.district}` : ""}.
              </p>
              <p className="mt-1.5 text-[14px] text-(--brand-forest-deep)/70">
                You&rsquo;re on our regular round, so you can have us every 4 weeks or just the once.
                We&rsquo;ll match you to your collection day before the first clean.
                {coverage.councilUrl && coverage.district ? (
                  <>
                    {" "}You can also{" "}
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
                  href={{
                    pathname: "/book/bins",
                    query: { postcode: coverage.postcode, plan: "monthly" },
                  }}
                  className="inline-flex rounded-md bg-(--brand-forest-deep) text-white px-5 py-2.5 text-[14px] font-medium hover:bg-black"
                >
                  Regular clean, every 4 weeks <span aria-hidden>→</span>
                </Link>
                <Link
                  href={{
                    pathname: "/book/bins",
                    query: { postcode: coverage.postcode, plan: "one-off" },
                  }}
                  className="inline-flex rounded-md border border-(--brand-forest-deep)/30 px-5 py-2.5 text-[14px] font-medium text-(--brand-forest-deep) hover:border-(--brand-forest-deep)"
                >
                  Just a one-off clean
                </Link>
              </div>
            </div>
          )}

          {coverage?.kind === "covered" && !coverage.monthly && (
            <div className="mt-6 rounded-md border border-(--brand-forest-deep)/20 bg-(--brand-cream-soft) p-4">
              <p className="flex items-center gap-2 text-[15px] font-medium text-(--brand-forest-deep)">
                <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden>
                  <path
                    d="M3 8.5l3 3 7-7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                We can do a one-off clean at {coverage.postcode}
                {coverage.district ? ` in ${coverage.district}` : ""}.
              </p>
              <p className="mt-1.5 text-[14px] text-(--brand-forest-deep)/70">
                Our regular every-4-weeks round covers {site.monthlyAreaLabel}{" "}
                for now, so around you it&rsquo;s one-off cleans — £10 for one bin,
                £15 for two, £25 for three or £30 for four, all done at the same
                time on your collection day.
              </p>
              <Link
                href={{
                  pathname: "/book/bins",
                  query: { postcode: coverage.postcode, plan: "one-off" },
                }}
                className="mt-4 inline-flex rounded-md bg-(--brand-forest-deep) text-white px-5 py-2.5 text-[14px] font-medium hover:bg-black"
              >
                Book a one-off clean <span aria-hidden>→</span>
              </Link>
              <div className="mt-4 border-t border-(--brand-forest-deep)/10 pt-4">
                <p className="text-[14px] text-(--brand-forest-deep)/70">
                  Want us every 4 weeks? Leave your email and we&rsquo;ll tell you the day the
                  regular round reaches {coverage.district || "your area"}.
                </p>
                <form action={joinWaitlist} className="mt-3 flex gap-2">
                  <input type="hidden" name="postcode" value={coverage.postcode} />
                  <input
                    type="email"
                    name="email"
                    placeholder="you@example.com"
                    required
                    className="flex-1 rounded-md border border-black/20 px-3 py-2.5 text-[15px] outline-none focus:border-(--brand-forest-deep) bg-white"
                  />
                  <SubmitButton className="rounded-md border border-(--brand-forest-deep)/30 px-4 py-2.5 text-[14px] font-medium text-(--brand-forest-deep) hover:border-(--brand-forest-deep) disabled:opacity-60 disabled:cursor-not-allowed transition-opacity">
                    Notify me
                  </SubmitButton>
                </form>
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
                We&rsquo;re in Berkshire, Hampshire and Surrey today. Leave your email below and we&rsquo;ll
                tell you the day we open a route near you.
              </p>
              <form action={joinWaitlist} className="mt-4 flex gap-2">
                <input type="hidden" name="postcode" value={coverage.postcode} />
                <input
                  type="email"
                  name="email"
                  placeholder="you@example.com"
                  required
                  className="flex-1 rounded-md border border-black/20 px-3 py-2.5 text-[15px] outline-none focus:border-(--brand-forest-deep) bg-white"
                />
                <SubmitButton className="rounded-md bg-(--brand-forest-deep) text-white px-4 py-2.5 text-[14px] font-medium hover:bg-black disabled:opacity-60 disabled:cursor-not-allowed transition-opacity">
                  Notify me
                </SubmitButton>
              </form>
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
