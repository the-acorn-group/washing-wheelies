import Link from "next/link";
import { redirect } from "next/navigation";
import { site } from "@/lib/site";
import { checkCoverage } from "@/lib/postcode";
import { noDraftDestination, readDraft, updateDraft } from "@/lib/booking-session";
import { Progress } from "../_components/progress";
import { BinsForm } from "../_components/bins-form";

export const metadata = { title: "Your bins" };

type Search = { started?: string; min?: string; postcode?: string; plan?: string };

// Sensible first-visit defaults: one general, one recycling.
const FALLBACKS = { general: 1, recycling: 1, garden: 0, food: 0 };

export default async function BinsStep({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;
  const draft = await readDraft();

  // We just created a draft and the cookie didn't come back, so the browser is
  // refusing them. Say so rather than bouncing to step 1, which would look like
  // the booking simply vanished, and would keep happening.
  const cookiesBlocked = !draft && params.started === "1";

  if (!draft && !cookiesBlocked) {
    redirect(noDraftDestination(params));
  }

  // Bounce back to step 1 if the postcode isn't (or no longer) in coverage, and
  // downgrade to a one-off outside the regular round's area.
  let plan = draft?.state.plan ?? "monthly";
  if (draft) {
    const coverage = await checkCoverage(draft.state.postcode);
    if (coverage && coverage.kind !== "covered") {
      redirect(`/book?${new URLSearchParams({ postcode: draft.state.postcode })}`);
    }
    if (coverage && coverage.kind === "covered" && !coverage.monthly && plan !== "one-off") {
      plan = "one-off";
      await updateDraft({ plan });
    }
  }

  // First visit gets the sensible default; a returning visitor sees what they
  // picked, even if that was zero of something.
  const state = draft?.state;
  const touched = state ? state.general + state.recycling + state.garden + state.food > 0 : false;
  const initial =
    touched && state
      ? {
          general: state.general,
          recycling: state.recycling,
          garden: state.garden,
          food: state.food,
        }
      : FALLBACKS;

  // Transient UI flag from the minimum-bins bounce, not booking state.
  const showMinNotice = params.min === "1" && plan === "monthly";

  return (
    <>
      <Progress current={2} />
      <main className="flex-1">
        <div className="mx-auto max-w-xl px-5 py-12 md:py-16">
          {cookiesBlocked ? (
            <>
              <h1 className="text-[1.9rem] md:text-[2.3rem] leading-tight font-semibold tracking-tight">
                We can&rsquo;t hold your booking
              </h1>
              <p className="mt-3 text-[16px] text-(--brand-forest-deep)/75">
                Your browser is blocking cookies for this site, and we need one small cookie to
                remember your booking as you move between steps. It holds a random reference and
                nothing else, no personal details, and nothing used for tracking.
              </p>
              <p className="mt-3 text-[16px] text-(--brand-forest-deep)/75">
                Allow cookies for this site and start again, or give us a ring and we&rsquo;ll take
                the booking over the phone, often quicker anyway.
              </p>
              <div className="mt-7 flex flex-col sm:flex-row sm:items-center gap-3 text-[14px]">
                <Link
                  href="/book"
                  className="inline-flex rounded-md bg-(--brand-forest-deep) text-white px-5 py-3 text-[15px] font-medium hover:bg-black"
                >
                  Try again
                </Link>
                <p className="text-(--brand-forest-deep)/65">
                  Or call{" "}
                  <a href={site.phoneHref} className="underline">
                    {site.phone}
                  </a>
                  , {site.hours}.
                </p>
              </div>
            </>
          ) : (
            <>
              <h1 className="text-[1.9rem] md:text-[2.3rem] leading-tight font-semibold tracking-tight">
                Which bins do you have?
              </h1>
              <p className="mt-3 text-[16px] text-(--brand-forest-deep)/75">
                Tick what&rsquo;s on your drive. Most households go with one general and one
                recycling. You can change this before you confirm.
              </p>

              {showMinNotice && (
                <p className="mt-4 rounded-md border border-(--ww-amber-deep)/30 bg-(--ww-amber)/10 px-4 py-3 text-[14.5px] text-(--brand-forest-deep)">
                  The regular round starts at two bins (your food caddy is washed free, so it
                  doesn&rsquo;t count towards the two). Add another bin, or go back and pick a
                  one-off clean instead.
                </p>
              )}

              <BinsForm
                draftToken={draft!.token}
                plan={plan}
                postcode={draft!.state.postcode}
                initial={initial}
              />
            </>
          )}
        </div>
      </main>
    </>
  );
}
