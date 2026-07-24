import Link from "next/link";
import Form from "next/form";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Progress } from "../_components/progress";
import { SaveProgress } from "../_components/booking-draft";
import { SubmitButton } from "../../_components/submit-button";
import { site, chargeableBins, priceForBins } from "@/lib/site";
import { checkCoverage } from "@/lib/postcode";
import { binDayLookupSupported, findBinDay, findBinDayAddresses } from "@/lib/bin-day";
import { recordResumeRequest } from "@/lib/crm";
import { sendQuoteEmail } from "@/lib/email";
import { WEEKDAYS } from "@/lib/crm-types";

// Step 3 of the booking flow: when should the clean happen. Fully server
// driven — the chosen mode, address and day live in the query string, and the
// live council lookups (lib/bin-day.ts, cached server-side) are awaited here
// and streamed in through Suspense. The only client JS is the auto-submitting
// address select, and the step works without it via the Find button.

function clampInt(value: string | undefined, max = 4) {
  const n = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(max, n);
}

// Earliest selectable custom date: tomorrow. Server-rendered per request, so
// this is a plain function rather than client state.
function tomorrowIso() {
  return new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

type BookingState = {
  postcode: string;
  plan: "monthly" | "one-off";
  general: number;
  recycling: number;
  garden: number;
  food: number;
};

function StateFields({ state, mode }: { state: BookingState; mode: string }) {
  return (
    <>
      <input type="hidden" name="postcode" value={state.postcode} />
      <input type="hidden" name="plan" value={state.plan} />
      <input type="hidden" name="general" value={state.general} />
      <input type="hidden" name="recycling" value={state.recycling} />
      <input type="hidden" name="garden" value={state.garden} />
      <input type="hidden" name="food" value={state.food} />
      <input type="hidden" name="when" value={mode} />
    </>
  );
}

function ContinueRow({ state }: { state: BookingState }) {
  return (
    <div className="flex items-center justify-between gap-3 md:pt-4 max-md:sticky max-md:bottom-0 max-md:z-10 max-md:-mx-5 max-md:mt-6 max-md:border-t max-md:border-black/10 max-md:bg-white/95 max-md:px-5 max-md:py-3 max-md:backdrop-blur">
      <Link
        href={{ pathname: "/book/bins", query: { ...state } }}
        className="text-[14px] text-(--brand-forest-deep)/65 hover:text-(--brand-forest-deep)"
      >
        ← Back
      </Link>
      <button
        type="submit"
        className="rounded-md bg-(--brand-forest-deep) text-white px-6 py-3 text-[15px] font-medium hover:bg-black"
      >
        Continue <span aria-hidden>→</span>
      </button>
    </div>
  );
}

const inputClass =
  "w-full rounded-md border border-black/20 px-3.5 py-3 text-[15px] outline-none focus:border-(--brand-forest-deep) bg-white";

// Native select arrows ignore padding and hug the right edge, so draw our own
// chevron inside the padding box instead.
function Select({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <span className="relative block w-full">
      <select {...props} className={`${inputClass} appearance-none pr-10 truncate ${className ?? ""}`}>
        {children}
      </select>
      <svg
        aria-hidden
        width="14"
        height="14"
        viewBox="0 0 16 16"
        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-(--brand-forest-deep)/50"
      >
        <path
          d="M3.5 6l4.5 4.5L12.5 6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

// Manual weekday picker: the fallback for unsupported councils, failed
// lookups, and "this isn't right" overrides.
function ManualDayForm({
  state,
  mode,
  defaultDay,
  addr,
  addrId,
  councilUrl,
  councilName,
  note,
}: {
  state: BookingState;
  mode: string;
  defaultDay: string;
  addr?: string;
  addrId?: string;
  councilUrl?: string | null;
  councilName?: string;
  note?: React.ReactNode;
}) {
  return (
    <form action="/book/details" method="get">
      <StateFields state={state} mode={mode} />
      {addr && <input type="hidden" name="addr" value={addr} />}
      {addrId && <input type="hidden" name="addrId" value={addrId} />}
      {addrId && <input type="hidden" name="override" value="1" />}
      {note}
      <label htmlFor="binDay" className="sr-only">
        Which day are your bins emptied?
      </label>
      <Select id="binDay" name="binDay" required defaultValue={defaultDay}>
        <option value="" disabled>
          Which day are your bins emptied?
        </option>
        {WEEKDAYS.map((d) => (
          <option key={d} value={d}>
            {d}
          </option>
        ))}
      </Select>
      <p className="mt-1.5 text-[12.5px] text-(--brand-forest-deep)/55">
        {councilUrl ? (
          <>
            Not sure?{" "}
            <a
              href={councilUrl}
              target="_blank"
              rel="noopener"
              className="underline text-(--brand-forest-deep)/80 hover:text-(--brand-forest-deep)"
            >
              Look yours up on {councilName || "your council"}&rsquo;s website
            </a>{" "}
            (opens in a new tab). We double-check it against the
            council&rsquo;s routes anyway.
          </>
        ) : (
          <>
            Not sure? Pick your best guess. We double-check it against the
            council&rsquo;s routes anyway.
          </>
        )}
      </p>
      <ContinueRow state={state} />
    </form>
  );
}

// The live-lookup panel for supported councils: address chooser (its own GET
// form reloading this page), then the council's answer with a locked day.
async function BinDaySection({
  state,
  mode,
  district,
  councilUrl,
  address,
  override,
  prevDay,
}: {
  state: BookingState;
  mode: string;
  district: string;
  councilUrl: string | null;
  address: string;
  override: boolean;
  prevDay: string;
}) {
  const addresses = await findBinDayAddresses(district, state.postcode);
  if (!addresses || !addresses.length) {
    return (
      <ManualDayForm
        state={state}
        mode={mode}
        defaultDay={prevDay}
        councilUrl={councilUrl}
        councilName={district}
      />
    );
  }

  const chosen = addresses.find((a) => a.id === address);

  return (
    <div className="space-y-3">
      {/* next/form: submitting soft-navigates to this same route with the new
          address in the URL, so the field and button stay mounted and only the
          result boundary below swaps. Degrades to a native GET form with no JS. */}
      <Form action="/book/when">
        <StateFields state={state} mode={mode} />
        <label
          htmlFor="address"
          className="block text-[13px] font-medium text-(--brand-forest-deep)/70 mb-1.5"
        >
          Your address
        </label>
        <div className="flex gap-2">
          <Select id="address" name="address" required defaultValue={chosen?.id ?? ""}>
            <option value="" disabled>
              Select your address…
            </option>
            {addresses.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </Select>
          <button
            type="submit"
            className="rounded-md border border-black/20 px-4 text-[14px] font-medium text-(--brand-forest-deep) hover:border-(--brand-forest-deep)"
          >
            Find
          </button>
        </div>
        {!chosen && (
          <p className="mt-1.5 text-[12.5px] text-(--brand-forest-deep)/55">
            We&rsquo;ll check {district}&rsquo;s live schedule for your address.
          </p>
        )}
      </Form>

      {chosen ? (
        <Suspense
          key={chosen.id}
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
          <DayResult
            state={state}
            mode={mode}
            district={district}
            councilUrl={councilUrl}
            chosen={chosen}
            override={override}
            prevDay={prevDay}
          />
        </Suspense>
      ) : (
        <div className="pt-1">
          <Link
            href={{ pathname: "/book/bins", query: { ...state } }}
            className="text-[14px] text-(--brand-forest-deep)/65 hover:text-(--brand-forest-deep)"
          >
            ← Back
          </Link>
        </div>
      )}
    </div>
  );
}

// Awaits the council's schedule for the chosen address, inside its own
// Suspense boundary so the address form above stays put while it loads.
async function DayResult({
  state,
  mode,
  district,
  councilUrl,
  chosen,
  override,
  prevDay,
}: {
  state: BookingState;
  mode: string;
  district: string;
  councilUrl: string | null;
  chosen: { id: string; label: string };
  override: boolean;
  prevDay: string;
}) {
  const result = await findBinDay(district, state.postcode, chosen.id);
  const day =
    result && (WEEKDAYS as readonly string[]).includes(result.day) ? result.day : "";
  const locked = Boolean(day) && !override;

  const hereQuery = { ...state, when: mode, address: chosen.id };

  return (
    <>
      {locked && (
        <form action="/book/details" method="get">
          <StateFields state={state} mode={mode} />
          <input type="hidden" name="binDay" value={day} />
          <input type="hidden" name="addr" value={chosen.label} />
          <input type="hidden" name="addrId" value={chosen.id} />

          <div className="rounded-md border border-(--ww-amber-deep)/30 bg-(--ww-amber)/10 p-5">
            <div className="flex items-center gap-2">
              <span
                aria-hidden
                className="size-6 rounded-full bg-(--ww-amber-deep) text-white flex items-center justify-center shrink-0"
              >
                <svg width="12" height="12" viewBox="0 0 16 16">
                  <path
                    d="M3 8.5 6.5 12 13 4.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <p className="text-[13px] font-medium uppercase tracking-wider text-(--ww-amber-deep)">
                We found your bin day!
              </p>
            </div>
            <p className="mt-3 text-[1.8rem] leading-none font-semibold tracking-tight text-(--brand-forest-deep)">
              {day}s
            </p>
            <p className="mt-2.5 text-[13.5px] text-(--brand-forest-deep)/70">
              {district} empties the bins at your address every {day}. We come
              round right after, so there&rsquo;s nothing else to do.
            </p>
            <p className="mt-3 text-[12.5px]">
              <Link
                href={{
                  pathname: "/book/when",
                  query: { ...hereQuery, override: "1" },
                }}
                className="underline text-(--brand-forest-deep)/65 hover:text-(--brand-forest-deep)"
              >
                This isn&rsquo;t right
              </Link>
            </p>
          </div>

          <ContinueRow state={state} />
        </form>
      )}

      {!locked && (
        <ManualDayForm
          state={state}
          mode={mode}
          defaultDay={prevDay || day}
          addr={chosen.label}
          addrId={chosen.id}
          councilUrl={councilUrl}
          councilName={district}
          note={
            day ? (
              <p className="mb-2 text-[12.5px] font-medium text-(--ww-amber-deep)">
                {district} says {day}s. Pick the day that&rsquo;s right, or{" "}
                <Link
                  href={{ pathname: "/book/when", query: hereQuery }}
                  className="underline"
                >
                  use the council&rsquo;s answer
                </Link>
                .
              </p>
            ) : (
              <p className="mb-2 text-[12.5px] text-(--brand-forest-deep)/55">
                We couldn&rsquo;t check the schedule just now, so pick the day
                below.
              </p>
            )
          }
        />
      )}
    </>
  );
}

function ModeCard({
  href,
  selected,
  title,
  body,
}: {
  href: { pathname: string; query: Record<string, string | number> };
  selected: boolean;
  title: string;
  body: string;
}) {
  return (
    <Link
      href={href}
      replace
      className={`flex items-start gap-3 rounded-md border px-4 py-3.5 transition-colors ${
        selected
          ? "border-(--brand-forest-deep)/40 bg-(--brand-cream-soft)"
          : "border-black/10 bg-white hover:border-black/25"
      }`}
    >
      <span
        aria-hidden
        className={`mt-0.5 size-4 shrink-0 rounded-full border ${
          selected
            ? "border-(--brand-forest-deep) border-[5px]"
            : "border-black/30"
        }`}
      />
      <span className="min-w-0">
        <span className="block font-medium text-[15px] text-(--brand-forest-deep)">
          {title}
        </span>
        <span className="block text-[13px] text-(--brand-forest-deep)/60">{body}</span>
      </span>
    </Link>
  );
}

// Optional "email me my quote" from this step: email the price plus a link to
// pick up here, and capture the visitor as a lead (which also arms the
// abandoned-booking reminder). `state` carries the current step's query.
async function emailQuote(formData: FormData) {
  "use server";
  const email = String(formData.get("email") ?? "").trim();
  const postcode = String(formData.get("postcode") ?? "").trim();
  const state = String(formData.get("state") ?? "");
  const plan: "monthly" | "one-off" =
    String(formData.get("plan") ?? "") === "one-off" ? "one-off" : "monthly";
  const bins = {
    general: clampInt(String(formData.get("general") ?? "0")),
    recycling: clampInt(String(formData.get("recycling") ?? "0")),
    garden: clampInt(String(formData.get("garden") ?? "0")),
    food: clampInt(String(formData.get("food") ?? "0")),
  };
  const totalPerClean = priceForBins(plan, chargeableBins(plan, bins));
  const url = `${site.url}/book/when${state ? `?${state}` : ""}`;

  if (email) {
    await recordResumeRequest({ email, postcode, draftUrl: url });
    try {
      await sendQuoteEmail({ to: email, url, postcode, plan, bins, totalPerClean });
    } catch (err) {
      console.error("[booking] quote email send failed", err);
    }
  }

  redirect(`/book/when${state ? `?${state}&` : "?"}quoteSent=1`);
}

export default async function BookStep3({
  searchParams,
}: {
  searchParams: Promise<{
    postcode?: string;
    plan?: string;
    general?: string;
    recycling?: string;
    garden?: string;
    food?: string;
    when?: string;
    address?: string;
    override?: string;
    binDay?: string;
    cleanDate?: string;
    quoteSent?: string;
  }>;
}) {
  const params = await searchParams;
  const postcode = (params.postcode ?? "").trim();
  let plan: "monthly" | "one-off" = params.plan === "one-off" ? "one-off" : "monthly";
  const counts = {
    general: clampInt(params.general),
    recycling: clampInt(params.recycling),
    garden: clampInt(params.garden),
    food: clampInt(params.food),
  };

  // Same guards as the surrounding steps: bounce to step 1 if the postcode
  // isn't in coverage, downgrade to one-off outside the regular round's area,
  // and send monthly bookings under the two-bin minimum back to the bins step.
  let councilUrl: string | null = null;
  let district = "";
  let lookupSupported = false;
  if (postcode) {
    const coverage = await checkCoverage(postcode);
    if (coverage && coverage.kind !== "covered") {
      redirect(`/book?${new URLSearchParams({ postcode }).toString()}`);
    }
    if (coverage && coverage.kind === "covered") {
      if (!coverage.monthly) plan = "one-off";
      councilUrl = coverage.councilUrl;
      district = coverage.district;
      lookupSupported = binDayLookupSupported(coverage.district);
    }
  }
  if (plan === "monthly" && chargeableBins(plan, counts) < site.pricing.monthly.minBins) {
    const qs = new URLSearchParams({
      postcode,
      plan,
      general: String(counts.general),
      recycling: String(counts.recycling),
      garden: String(counts.garden),
      food: String(counts.food),
    });
    qs.set("min", "1");
    redirect(`/book/bins?${qs.toString()}`);
  }

  const state: BookingState = { postcode, plan, ...counts };
  const mode = plan === "one-off" && params.when === "date" ? "date" : "bin-day";
  const address = (params.address ?? "").trim();
  const override = params.override === "1";
  const prevDay = (WEEKDAYS as readonly string[]).includes(params.binDay ?? "")
    ? (params.binDay as string)
    : "";
  const cleanDate = (params.cleanDate ?? "").trim();
  const minDate = tomorrowIso();
  const quoteSent = params.quoteSent === "1";

  const total = priceForBins(plan, chargeableBins(plan, counts));
  const binsSummary =
    [
      counts.general && `${counts.general} general`,
      counts.recycling && `${counts.recycling} recycling`,
      counts.garden && `${counts.garden} garden`,
      counts.food && `${counts.food} food`,
    ]
      .filter(Boolean)
      .join(", ") || "your bins";
  // State that resumes this step, for the quote email's "finish" link.
  const continueState = new URLSearchParams({
    postcode,
    plan,
    general: String(counts.general),
    recycling: String(counts.recycling),
    garden: String(counts.garden),
    food: String(counts.food),
    when: mode,
    ...(address ? { address } : {}),
    ...(prevDay ? { binDay: prevDay } : {}),
    ...(cleanDate ? { cleanDate } : {}),
  }).toString();

  const carry = {
    ...state,
    ...(address ? { address } : {}),
    ...(override ? { override: "1" } : {}),
    ...(prevDay ? { binDay: prevDay } : {}),
    ...(cleanDate ? { cleanDate } : {}),
  };

  const binDayPanel = lookupSupported ? (
    <Suspense
      fallback={
        <p className="text-[14px] text-(--brand-forest-deep)/55">
          Loading addresses for {postcode}…
        </p>
      }
    >
      <BinDaySection
        state={state}
        mode={mode}
        district={district}
        councilUrl={councilUrl}
        address={address}
        override={override}
        prevDay={prevDay}
      />
    </Suspense>
  ) : (
    <ManualDayForm
      state={state}
      mode={mode}
      defaultDay={prevDay}
      councilUrl={councilUrl}
      councilName={district}
    />
  );

  return (
    <>
      <SaveProgress label="Clean day" signal={JSON.stringify(params)} />
      <Progress current={3} />
      <main className="flex-1">
        <div className="mx-auto max-w-xl px-5 py-12 md:py-16">
          <h1 className="text-[1.9rem] md:text-[2.3rem] leading-tight font-semibold tracking-tight">
            {plan === "monthly"
              ? "Which day are your bins emptied?"
              : "When should we come?"}
          </h1>
          <p className="mt-3 text-[16px] text-(--brand-forest-deep)/75">
            {plan === "monthly"
              ? "The round visits every 4 weeks, right after the council empties your bins, so all we need is your collection day."
              : "Pick your usual bin collection day and we'll clean right after the round, or choose a date that suits you."}
          </p>

          {total > 0 && (
            <p className="mt-4 text-[15px] text-(--brand-forest-deep)/80">
              Your clean is{" "}
              <span className="font-semibold text-(--brand-forest-deep)">
                £{total} per visit
              </span>{" "}
              for {binsSummary}
              {plan === "monthly" ? ", every 4 weeks" : ""}.
            </p>
          )}

          {plan === "one-off" && (
            <div className="mt-7 space-y-3">
              <ModeCard
                href={{ pathname: "/book/when", query: { ...carry, when: "bin-day" } }}
                selected={mode === "bin-day"}
                title="On my bin collection day"
                body="We clean right after the council empties your bins."
              />
              <ModeCard
                href={{ pathname: "/book/when", query: { ...carry, when: "date" } }}
                selected={mode === "date"}
                title="A date that suits me"
                body="Handy if your bins have just been emptied."
              />
            </div>
          )}

          <div className={plan === "one-off" ? "mt-5" : "mt-7"}>
            {mode === "date" ? (
              <form action="/book/details" method="get">
                <StateFields state={state} mode={mode} />
                <label htmlFor="cleanDate" className="sr-only">
                  Pick a date
                </label>
                <input
                  id="cleanDate"
                  name="cleanDate"
                  type="date"
                  required
                  min={minDate}
                  defaultValue={cleanDate}
                  className={inputClass}
                />
                <p className="mt-1.5 text-[12.5px] text-(--brand-forest-deep)/55">
                  Bins need to be empty on the day. We&rsquo;ll confirm the slot
                  by email.
                </p>
                <ContinueRow state={state} />
              </form>
            ) : (
              binDayPanel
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
                  Quote sent — check your inbox.
                </p>
              ) : (
                <>
                  <p className="text-[14px] font-medium text-(--brand-forest-deep)">
                    Want your quote emailed to you?
                  </p>
                  <p className="mt-1 text-[13px] text-(--brand-forest-deep)/70">
                    We&rsquo;ll send your £{total} quote and a link to pick up
                    where you left off. No card needed.
                  </p>
                  <form action={emailQuote} className="mt-3 flex gap-2">
                    <input type="hidden" name="postcode" value={postcode} />
                    <input type="hidden" name="plan" value={plan} />
                    <input type="hidden" name="general" value={counts.general} />
                    <input type="hidden" name="recycling" value={counts.recycling} />
                    <input type="hidden" name="garden" value={counts.garden} />
                    <input type="hidden" name="food" value={counts.food} />
                    <input type="hidden" name="state" value={continueState} />
                    <input
                      type="email"
                      name="email"
                      required
                      placeholder="you@example.com"
                      autoComplete="email"
                      className="min-w-0 flex-1 rounded-md border border-black/20 px-3 py-2.5 text-[15px] outline-none focus:border-(--brand-forest-deep) bg-white"
                    />
                    <SubmitButton
                      pendingLabel="Sending…"
                      className="shrink-0 rounded-md border border-(--brand-forest-deep)/30 px-4 py-2.5 text-[14px] font-medium text-(--brand-forest-deep) hover:border-(--brand-forest-deep) disabled:opacity-60 disabled:cursor-not-allowed transition-opacity"
                    >
                      Email quote
                    </SubmitButton>
                  </form>
                </>
              )}
            </div>
          )}
        </div>
      </main>
    </>
  );
}
