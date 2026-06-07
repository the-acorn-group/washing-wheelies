import Link from "next/link";
import { redirect } from "next/navigation";
import { site } from "@/lib/site";
import { sendWaitlistEmail } from "@/lib/email";
import { checkCoverage } from "@/lib/postcode";
import { consumeRateLimit } from "@/lib/rate-limit";
import { storeLeadSubmission } from "@/lib/lead-store";
import { requestFingerprint, trackServerEvent } from "@/lib/tracking";
import { isSpamSubmission, validateWaitlist } from "@/lib/submissions";
import { Progress } from "./_components/progress";
import { SubmitButton } from "../_components/submit-button";
import { FunnelTracker } from "../_components/funnel-tracker";
import { AntiSpamFields } from "../_components/anti-spam-fields";

async function joinWaitlist(formData: FormData) {
  "use server";

  const email = String(formData.get("email") ?? "").trim();
  const postcode = String(formData.get("postcode") ?? "").trim();
  const website = String(formData.get("website") ?? "");

  if (isSpamSubmission(website)) {
    redirect(`/book/waitlist?${new URLSearchParams({ postcode }).toString()}`);
  }

  const { sourceIp, userAgent } = await requestFingerprint();
  const limited = consumeRateLimit(`waitlist:${sourceIp}`, { max: 8, windowMs: 10 * 60_000 });
  if (!limited.allowed) {
    redirect(`/book?${new URLSearchParams({ postcode, error: "rate-limit" }).toString()}`);
  }

  const valid = validateWaitlist({ email, postcode });
  if (!valid.ok) {
    redirect(`/book?${new URLSearchParams({ postcode, error: "waitlist-invalid" }).toString()}`);
  }

  await storeLeadSubmission({
    leadType: "waitlist",
    email: valid.data.email,
    sourceIp,
    userAgent,
    payload: { postcode: valid.data.postcode },
  });

  try {
    await sendWaitlistEmail(valid.data.email, valid.data.postcode);
  } catch (err) {
    console.error("[waitlist] email send failed", err);
  }

  await trackServerEvent("waitlist_joined", { postcode: valid.data.postcode });

  const qs = new URLSearchParams({ postcode: valid.data.postcode, email: valid.data.email });
  redirect(`/book/waitlist?${qs.toString()}`);
}

export default async function BookStep1({
  searchParams,
}: {
  searchParams: Promise<{ postcode?: string; error?: string }>;
}) {
  const params = await searchParams;
  const raw = (params.postcode ?? "").trim();
  const coverage = raw ? await checkCoverage(raw) : null;
  const postcodeForForm =
    coverage && coverage.kind !== "invalid" ? coverage.postcode : raw;

  const error = params.error ?? "";

  return (
    <>
      {raw ? (
        <FunnelTracker
          event="booking_postcode_checked"
          metadata={{ postcode: raw, result: coverage?.kind ?? "empty" }}
        />
      ) : null}
      <Progress current={1} />
      <main className="flex-1">
        <div className="mx-auto max-w-xl px-5 py-12 md:py-16">
          <h1 className="text-[1.9rem] md:text-[2.3rem] leading-tight font-semibold tracking-tight">
            Let&rsquo;s check your postcode
          </h1>
          <p className="mt-3 text-[16px] text-(--brand-forest-deep)/75">
            We&rsquo;ll confirm you&rsquo;re on a route, then get you a price in under a minute.
            No card needed.
          </p>

          {error === "rate-limit" ? (
            <div className="mt-5 rounded-md border border-red-200 bg-red-50 p-3 text-[14px] text-red-900">
              Too many attempts right now. Please wait a few minutes and try again.
            </div>
          ) : null}

          {error === "waitlist-invalid" ? (
            <div className="mt-5 rounded-md border border-red-200 bg-red-50 p-3 text-[14px] text-red-900">
              Please enter a valid email and postcode to join the waitlist.
            </div>
          ) : null}

          {coverage?.kind === "covered" && (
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
              <Link
                href={{ pathname: "/book/bins", query: { postcode: coverage.postcode } }}
                className="mt-4 inline-flex rounded-md bg-(--brand-forest-deep) text-white px-5 py-2.5 text-[14px] font-medium hover:bg-black"
              >
                Continue <span aria-hidden>→</span>
              </Link>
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
                <AntiSpamFields />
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
