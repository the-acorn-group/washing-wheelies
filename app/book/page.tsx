import { redirect } from "next/navigation";
import { site } from "@/lib/site";
import { sendWaitlistEmail } from "@/lib/email";
import { Progress } from "./_components/progress";
import { SubmitButton } from "../_components/submit-button";

const COVERED_PREFIXES = ["RG", "SL", "GU", "SO", "SP", "RH"];

async function joinWaitlist(formData: FormData) {
  "use server";
  const email = String(formData.get("email") ?? "").trim();
  const postcode = String(formData.get("postcode") ?? "").trim();
  try {
    await sendWaitlistEmail(email, postcode);
  } catch (err) {
    console.error("[waitlist] email send failed", err);
  }
  const qs = new URLSearchParams({ postcode, email });
  redirect(`/book/waitlist?${qs.toString()}`);
}

function normalisePostcode(raw: string) {
  return raw.toUpperCase().replace(/\s+/g, " ").trim();
}

function checkCoverage(postcode: string) {
  if (!postcode) return null;
  const p = normalisePostcode(postcode);
  const prefix = p.match(/^[A-Z]{1,2}/)?.[0];
  if (!prefix) return { ok: false, prefix: null };
  return { ok: COVERED_PREFIXES.includes(prefix), prefix };
}

export default async function BookStep1({
  searchParams,
}: {
  searchParams: Promise<{ postcode?: string }>;
}) {
  const params = await searchParams;
  const raw = (params.postcode ?? "").trim();
  const postcode = raw ? normalisePostcode(raw) : "";
  const coverage = checkCoverage(postcode);

  return (
    <>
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

          {coverage?.ok && (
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
                Great news, we cover {postcode}.
              </p>
              <p className="mt-1.5 text-[14px] text-(--brand-forest-deep)/70">
                We&rsquo;ll match you to your council collection day on the next step.
              </p>
            </div>
          )}

          {coverage && !coverage.ok && (
            <div className="mt-6 rounded-md border border-(--ww-amber-deep)/30 bg-white p-4">
              <p className="text-[15px] font-medium text-(--brand-forest-deep)">
                We don&rsquo;t cover {postcode} yet.
              </p>
              <p className="mt-1.5 text-[14px] text-(--brand-forest-deep)/70">
                We&rsquo;re in Berkshire, Hampshire and Surrey today. Leave your email below and we&rsquo;ll
                tell you the day we open a route near you.
              </p>
              <form action={joinWaitlist} className="mt-4 flex gap-2">
                <input type="hidden" name="postcode" value={postcode} />
                <input
                  type="email"
                  name="email"
                  placeholder="you@example.com"
                  required
                  className="flex-1 rounded-md border border-black/20 px-3 py-2.5 text-[15px] outline-none focus:border-(--brand-forest-deep) bg-white"
                />
                <SubmitButton
                  className="rounded-md bg-(--brand-forest-deep) text-white px-4 py-2.5 text-[14px] font-medium hover:bg-black disabled:opacity-60 disabled:cursor-not-allowed transition-opacity"
                >
                  Notify me
                </SubmitButton>
              </form>
            </div>
          )}

          <form action="/book/bins" method="get" className="mt-7">
            <label
              htmlFor="postcode"
              className="block text-[14px] font-medium text-(--brand-forest-deep)/70 mb-2"
            >
              {coverage?.ok ? "Looks good, or change postcode" : "Your postcode"}
            </label>
            <div className="flex shadow-sm">
              <input
                id="postcode"
                name="postcode"
                defaultValue={postcode}
                placeholder="e.g. RG4 7AA"
                autoComplete="postal-code"
                spellCheck={false}
                required
                className="flex-1 border border-black/20 rounded-l-md px-3.5 py-3.5 text-[16px] outline-none focus:border-(--brand-forest-deep) bg-white"
              />
              <button
                type="submit"
                className="rounded-r-md bg-(--brand-forest-deep) text-white px-6 py-3.5 text-[15px] font-medium hover:bg-black"
                disabled={coverage ? !coverage.ok : false}
              >
                {coverage?.ok ? "Continue" : "Check"}
                <span aria-hidden> →</span>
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
