import Link from "next/link";
import { redirect } from "next/navigation";
import { Progress } from "../_components/progress";
import { SaveProgress } from "../_components/booking-draft";
import { AddressField } from "../_components/address-field";
import { SubmitButton } from "../../_components/submit-button";
import { addressLookupConfigured } from "@/lib/address";
import { site, chargeableBins, priceForBins } from "@/lib/site";
import { sendBookingEmails, sendResumeLink } from "@/lib/email";
import { recordBooking, recordResumeRequest } from "@/lib/crm";
import { PLAN_LABELS, WEEKDAYS, type CustomerPlan } from "@/lib/crm-types";
import { checkCoverage } from "@/lib/postcode";
import { sendAdminPush } from "@/lib/push";

function clampInt(value: string | undefined, max = 4) {
  const n = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(max, n);
}

// Turn a submitted yyyy-mm-dd into a display string like "Tue 4 Aug 2026",
// rejecting garbage and past dates (today is fine; the min attribute is
// client-side courtesy only).
function formatCleanDate(raw: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return "";
  const date = new Date(`${raw}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return "";
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/London",
  }).format(new Date());
  if (raw < today) return "";
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

// Resolve the "when" choice made on the previous step into the collectionDay
// string we persist: the customer's bin collection day, or (on one-offs only)
// a specific date. Anything invalid degrades to empty, and the owner confirms
// the slot by email either way. Used on the submitted form values and again
// on the query params for the sidebar summary.
function resolveCollectionDay(
  plan: CustomerPlan,
  when: string,
  binDay: string,
  cleanDate: string,
): string {
  if (plan === "one-off" && when === "date") return formatCleanDate(cleanDate);
  if ((WEEKDAYS as readonly string[]).includes(binDay)) {
    return plan === "monthly" ? binDay : `${binDay} (bin day)`;
  }
  return "";
}

async function submitBooking(formData: FormData) {
  "use server";
  const postcode = String(formData.get("postcode") ?? "").trim();
  // Re-derive plan availability server-side so a tampered form can't book the
  // regular round outside its area.
  let plan: CustomerPlan =
    String(formData.get("plan") ?? "") === "one-off" ? "one-off" : "monthly";
  if (plan === "monthly") {
    const coverage = await checkCoverage(postcode);
    if (!coverage || coverage.kind !== "covered" || !coverage.monthly) {
      plan = "one-off";
    }
  }
  const bins = {
    general: clampInt(String(formData.get("general") ?? "0")),
    recycling: clampInt(String(formData.get("recycling") ?? "0")),
    garden: clampInt(String(formData.get("garden") ?? "0")),
    food: clampInt(String(formData.get("food") ?? "0")),
  };
  // The regular round starts at two bins (the free caddy doesn't count).
  if (plan === "monthly" && chargeableBins(plan, bins) < site.pricing.monthly.minBins) {
    const qs = new URLSearchParams({
      postcode,
      plan,
      general: String(bins.general),
      recycling: String(bins.recycling),
      garden: String(bins.garden),
      food: String(bins.food),
    });
    qs.set("min", "1");
    redirect(`/book/bins?${qs.toString()}`);
  }
  const totalPerClean = priceForBins(plan, chargeableBins(plan, bins));

  const firstName = String(formData.get("firstName") ?? "").trim();
  const lastName = String(formData.get("lastName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();

  const collectionDay = resolveCollectionDay(
    plan,
    String(formData.get("when") ?? ""),
    String(formData.get("binDay") ?? ""),
    String(formData.get("cleanDate") ?? ""),
  );

  const booking = {
    firstName,
    lastName,
    email,
    phone,
    address,
    notes,
    postcode,
    plan,
    bins,
    totalPerClean,
    collectionDay,
  };

  const { id: customerId, ref } = await recordBooking(booking);

  try {
    await sendBookingEmails({ ...booking, ref, customerId });
  } catch (err) {
    console.error("[booking] email send failed", err);
  }

  await sendAdminPush({
    title: `New booking · £${totalPerClean}/clean`,
    body: [`${firstName} ${lastName}`, postcode, PLAN_LABELS[plan], collectionDay]
      .filter(Boolean)
      .join(" · "),
    url: customerId ? `/admin/customers/${customerId}` : "/admin",
  });

  const params = new URLSearchParams({
    ref,
    postcode,
    plan,
    general: String(bins.general),
    recycling: String(bins.recycling),
    garden: String(bins.garden),
    food: String(bins.food),
    firstName,
  });
  if (collectionDay) params.set("when", collectionDay);
  redirect(`/book/done?${params.toString()}`);
}

// Email a "finish your booking" link so the visitor can resume on any device,
// and capture them as a lead. `state` carries the current step's query so we
// redirect back here (with linkSent=1) preserving everything they entered.
async function emailResumeLink(formData: FormData) {
  "use server";
  const email = String(formData.get("email") ?? "").trim();
  const postcode = String(formData.get("postcode") ?? "").trim();
  const state = String(formData.get("state") ?? "");
  const url = `${site.url}/book/details${state ? `?${state}` : ""}`;

  if (email) {
    await recordResumeRequest({ email, postcode, draftUrl: url });
    try {
      await sendResumeLink({ to: email, url, postcode });
    } catch (err) {
      console.error("[booking] resume link send failed", err);
    }
  }

  redirect(`/book/details${state ? `?${state}&` : "?"}linkSent=1`);
}

export default async function BookStep4({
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
    binDay?: string;
    cleanDate?: string;
    addr?: string;
    addrId?: string;
    override?: string;
    linkSent?: string;
  }>;
}) {
  const params = await searchParams;
  const postcode = (params.postcode ?? "").trim();
  const plan: CustomerPlan = params.plan === "one-off" ? "one-off" : "monthly";
  const when = (params.when ?? "").trim();
  const binDay = (params.binDay ?? "").trim();
  const cleanDate = (params.cleanDate ?? "").trim();
  const addr = (params.addr ?? "").trim();
  const addrId = (params.addrId ?? "").trim();
  const override = params.override === "1";
  const collectionDay = resolveCollectionDay(plan, when, binDay, cleanDate);
  const counts = {
    general: clampInt(params.general),
    recycling: clampInt(params.recycling),
    garden: clampInt(params.garden),
    food: clampInt(params.food),
  };
  // Bounce back to the bins step if a monthly booking is under the two-bin
  // minimum (the free caddy doesn't count).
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

  const total = priceForBins(plan, chargeableBins(plan, counts));
  const linkSent = params.linkSent === "1";

  // The full step state, used both for the "email me a link" resume URL and to
  // redirect back here after sending without losing anything.
  const resumeState = new URLSearchParams({
    postcode,
    plan,
    general: String(counts.general),
    recycling: String(counts.recycling),
    garden: String(counts.garden),
    food: String(counts.food),
    when,
    binDay,
    cleanDate,
    ...(addr ? { addr } : {}),
    ...(addrId ? { addrId } : {}),
  }).toString();

  return (
    <>
      <SaveProgress label="Your details" signal={JSON.stringify(params)} />
      <Progress current={4} />
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-5 py-12 md:py-16 grid gap-10 md:grid-cols-5">
          <div className="md:col-span-3">
            <h1 className="text-[1.9rem] md:text-[2.3rem] leading-tight font-semibold tracking-tight">
              Last bit, your details
            </h1>
            <p className="mt-3 text-[16px] text-(--brand-forest-deep)/75">
              We&rsquo;ll send a confirmation with your collection day and a link to manage your booking.
            </p>

            <form action={submitBooking} className="mt-7 space-y-4">
              <input type="hidden" name="postcode" value={postcode} />
              <input type="hidden" name="plan" value={plan} />
              <input type="hidden" name="general" value={counts.general} />
              <input type="hidden" name="recycling" value={counts.recycling} />
              <input type="hidden" name="garden" value={counts.garden} />
              <input type="hidden" name="food" value={counts.food} />
              <input type="hidden" name="when" value={when} />
              <input type="hidden" name="binDay" value={binDay} />
              <input type="hidden" name="cleanDate" value={cleanDate} />

              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  id="firstName"
                  name="firstName"
                  label="First name"
                  autoComplete="given-name"
                  required
                />
                <Field
                  id="lastName"
                  name="lastName"
                  label="Last name"
                  autoComplete="family-name"
                  required
                />
              </div>

              <Field
                id="email"
                name="email"
                type="email"
                label="Email"
                autoComplete="email"
                required
              />

              <Field
                id="phone"
                name="phone"
                type="tel"
                label="Mobile"
                autoComplete="tel"
                required
              />

              <AddressField
                postcode={postcode}
                defaultValue={addr}
                lookupAvailable={addressLookupConfigured()}
                hint={`Postcode ${postcode || "-"} (we'll match this to your bin collection)`}
              />

              <div>
                <label
                  htmlFor="notes"
                  className="block text-[14px] font-medium text-(--brand-forest-deep)/70 mb-2"
                >
                  Access notes <span className="font-normal text-(--brand-forest-deep)/50">(optional)</span>
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  rows={3}
                  placeholder="e.g. side gate code, where the bins live, dogs in the garden…"
                  className="w-full rounded-md border border-black/20 px-3.5 py-3 text-[15px] outline-none focus:border-(--brand-forest-deep) bg-white resize-y"
                />
              </div>

              <p className="pt-2 text-[12.5px] text-(--brand-forest-deep)/55">
                By submitting you agree to our{" "}
                <Link href="/terms" className="underline" target="_blank">
                  terms
                </Link>{" "}
                and our{" "}
                <Link href="/privacy" className="underline" target="_blank">
                  privacy policy
                </Link>
                .
              </p>

              <div className="flex items-center justify-between gap-3 md:pt-2 max-md:sticky max-md:bottom-0 max-md:z-10 max-md:-mx-5 max-md:mt-6 max-md:border-t max-md:border-black/10 max-md:bg-white/95 max-md:px-5 max-md:py-3 max-md:backdrop-blur">
                <Link
                  href={{
                    pathname: "/book/when",
                    query: {
                      postcode,
                      plan,
                      ...counts,
                      when,
                      binDay,
                      cleanDate,
                      ...(addrId ? { address: addrId } : {}),
                      ...(override ? { override: "1" } : {}),
                    },
                  }}
                  className="text-[14px] text-(--brand-forest-deep)/65 hover:text-(--brand-forest-deep)"
                >
                  ← Back
                </Link>
                <SubmitButton pendingLabel="Sending…">
                  Confirm booking <span aria-hidden>→</span>
                </SubmitButton>
              </div>
            </form>

            <div className="mt-8 rounded-md border border-black/10 bg-(--brand-cream-soft) p-4">
              <p className="text-[14px] font-medium text-(--brand-forest-deep)">
                Not ready to finish?
              </p>
              {linkSent ? (
                <p className="mt-1.5 flex items-center gap-1.5 text-[13.5px] font-medium text-(--ww-amber-deep)">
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
                  Link sent — check your inbox to pick up on any device.
                </p>
              ) : (
                <>
                  <p className="mt-1 text-[13px] text-(--brand-forest-deep)/70">
                    We&rsquo;ll email you a link so you can come back and finish on any device.
                  </p>
                  <form action={emailResumeLink} className="mt-3 flex gap-2">
                    <input type="hidden" name="postcode" value={postcode} />
                    <input type="hidden" name="state" value={resumeState} />
                    <input
                      type="email"
                      name="email"
                      required
                      placeholder="you@example.com"
                      autoComplete="email"
                      className="flex-1 rounded-md border border-black/20 px-3 py-2.5 text-[15px] outline-none focus:border-(--brand-forest-deep) bg-white"
                    />
                    <SubmitButton
                      pendingLabel="Sending…"
                      className="shrink-0 rounded-md border border-(--brand-forest-deep)/30 px-4 py-2.5 text-[14px] font-medium text-(--brand-forest-deep) hover:border-(--brand-forest-deep) disabled:opacity-60 disabled:cursor-not-allowed transition-opacity"
                    >
                      Email me a link
                    </SubmitButton>
                  </form>
                </>
              )}
            </div>
          </div>

          <aside className="md:col-span-2">
            <div className="md:sticky md:top-6 rounded-md border border-black/10 bg-(--brand-cream-soft) p-5">
              <p className="text-[13px] font-medium uppercase tracking-wider text-(--brand-forest-deep)/60">
                Your booking
              </p>

              <dl className="mt-4 space-y-3 text-[14.5px]">
                <Row label="Postcode" value={postcode || "-"} />
                <Row
                  label="Bins"
                  value={
                    [
                      counts.general && `${counts.general} general`,
                      counts.recycling && `${counts.recycling} recycling`,
                      counts.garden && `${counts.garden} garden`,
                      counts.food && `${counts.food} food`,
                    ]
                      .filter(Boolean)
                      .join(", ") || "-"
                  }
                />
                <Row label="Plan" value={PLAN_LABELS[plan]} />
                {collectionDay && (
                  <Row
                    label={plan === "monthly" ? "Collection day" : "Clean day"}
                    value={collectionDay}
                  />
                )}
              </dl>

              <div className="mt-5 pt-5 border-t border-black/10 flex items-baseline justify-between">
                <span className="text-[14px] text-(--brand-forest-deep)/70">
                  Total per visit
                </span>
                <span className="text-[1.6rem] font-semibold text-(--brand-forest-deep) leading-none">
                  £{total}
                </span>
              </div>

              {plan === "monthly" && counts.food > 0 && (
                <p className="mt-2 text-[12.5px] font-medium text-(--ww-amber-deep)">
                  Food caddy wash included free.
                </p>
              )}

              <p className="mt-3 text-[12.5px] text-(--brand-forest-deep)/55">
                {plan === "one-off"
                  ? "No card needed today. You pay by contactless card on the day of the clean."
                  : "No card needed today. We'll confirm your collection day by email before the first clean."}
              </p>
            </div>
          </aside>
        </div>
      </main>
    </>
  );
}

function Field({
  id,
  name,
  label,
  type = "text",
  autoComplete,
  required,
  hint,
  defaultValue,
}: {
  id: string;
  name: string;
  label: string;
  type?: string;
  autoComplete?: string;
  required?: boolean;
  hint?: string;
  defaultValue?: string;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-[14px] font-medium text-(--brand-forest-deep)/70 mb-2"
      >
        {label}
        {!required && (
          <span className="font-normal text-(--brand-forest-deep)/50"> (optional)</span>
        )}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        autoComplete={autoComplete}
        required={required}
        defaultValue={defaultValue}
        className="w-full rounded-md border border-black/20 px-3.5 py-3 text-[15px] outline-none focus:border-(--brand-forest-deep) bg-white"
      />
      {hint && <p className="mt-1.5 text-[12.5px] text-(--brand-forest-deep)/55">{hint}</p>}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-(--brand-forest-deep)/60">{label}</dt>
      <dd className="font-medium text-(--brand-forest-deep) text-right">{value}</dd>
    </div>
  );
}
