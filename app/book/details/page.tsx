import Link from "next/link";
import { redirect } from "next/navigation";
import { Progress } from "../_components/progress";
import { SubmitButton } from "../../_components/submit-button";
import { AntiSpamFields } from "../../_components/anti-spam-fields";
import { FunnelTracker } from "../../_components/funnel-tracker";
import { site } from "@/lib/site";
import { sendBookingEmails } from "@/lib/email";
import { consumeRateLimit } from "@/lib/rate-limit";
import { storeLeadSubmission } from "@/lib/lead-store";
import { requestFingerprint, trackServerEvent } from "@/lib/tracking";
import { clampInt, isSpamSubmission, validateBooking } from "@/lib/submissions";

function priceForBins(bins: number) {
  return bins * site.pricing.perBin;
}

function makeRef() {
  const part = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `WW-${part}`;
}

async function submitBooking(formData: FormData) {
  "use server";

  const postcode = String(formData.get("postcode") ?? "").trim();
  const general = String(formData.get("general") ?? "0");
  const recycling = String(formData.get("recycling") ?? "0");
  const garden = String(formData.get("garden") ?? "0");
  const food = String(formData.get("food") ?? "0");

  const website = String(formData.get("website") ?? "");

  const baseParams = new URLSearchParams({ postcode, general, recycling, garden, food });

  if (isSpamSubmission(website)) {
    redirect(`/book/done?${new URLSearchParams({ ref: makeRef(), postcode, firstName: "there" }).toString()}`);
  }

  const { sourceIp, userAgent } = await requestFingerprint();
  const limited = consumeRateLimit(`booking:${sourceIp}`, { max: 6, windowMs: 10 * 60_000 });
  if (!limited.allowed) {
    baseParams.set("error", "rate-limit");
    redirect(`/book/details?${baseParams.toString()}`);
  }

  const valid = validateBooking({
    firstName: String(formData.get("firstName") ?? ""),
    lastName: String(formData.get("lastName") ?? ""),
    email: String(formData.get("email") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    address: String(formData.get("address") ?? ""),
    notes: String(formData.get("notes") ?? ""),
    postcode,
    general,
    recycling,
    garden,
    food,
  });

  if (!valid.ok) {
    baseParams.set("error", "invalid");
    redirect(`/book/details?${baseParams.toString()}`);
  }

  const ref = makeRef();

  await storeLeadSubmission({
    leadType: "booking",
    ref,
    email: valid.data.email,
    sourceIp,
    userAgent,
    payload: {
      firstName: valid.data.firstName,
      lastName: valid.data.lastName,
      phone: valid.data.phone,
      address: valid.data.address,
      postcode: valid.data.postcode,
      bins: valid.data.bins,
      totalBins: valid.data.totalBins,
      totalPerClean: valid.data.totalPerClean,
      notes: valid.data.notes,
    },
  });

  try {
    await sendBookingEmails({
      ref,
      firstName: valid.data.firstName,
      lastName: valid.data.lastName,
      email: valid.data.email,
      phone: valid.data.phone,
      address: valid.data.address,
      notes: valid.data.notes,
      postcode: valid.data.postcode,
      bins: valid.data.bins,
      totalPerClean: valid.data.totalPerClean,
    });
  } catch (err) {
    console.error("[booking] email send failed", err);
  }

  await trackServerEvent("booking_submitted", {
    ref,
    postcode: valid.data.postcode,
    totalBins: valid.data.totalBins,
    totalPerClean: valid.data.totalPerClean,
  });

  const params = new URLSearchParams({
    ref,
    postcode: valid.data.postcode,
    general: String(valid.data.bins.general),
    recycling: String(valid.data.bins.recycling),
    garden: String(valid.data.bins.garden),
    food: String(valid.data.bins.food),
    firstName: valid.data.firstName,
  });
  redirect(`/book/done?${params.toString()}`);
}

export default async function BookStep3({
  searchParams,
}: {
  searchParams: Promise<{
    postcode?: string;
    general?: string;
    recycling?: string;
    garden?: string;
    food?: string;
    error?: string;
  }>;
}) {
  const params = await searchParams;
  const postcode = (params.postcode ?? "").trim();
  const counts = {
    general: clampInt(params.general),
    recycling: clampInt(params.recycling),
    garden: clampInt(params.garden),
    food: clampInt(params.food),
  };
  const totalBins = counts.general + counts.recycling + counts.garden + counts.food;
  const total = priceForBins(totalBins);
  const error = params.error ?? "";

  return (
    <>
      <FunnelTracker event="booking_details_viewed" metadata={{ postcode, totalBins }} />
      <Progress current={3} />
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-5 py-12 md:py-16 grid gap-10 md:grid-cols-5">
          <div className="md:col-span-3">
            <h1 className="text-[1.9rem] md:text-[2.3rem] leading-tight font-semibold tracking-tight">
              Last bit, your details
            </h1>
            <p className="mt-3 text-[16px] text-(--brand-forest-deep)/75">
              We&rsquo;ll send a confirmation with your collection day and a link to manage your booking.
            </p>

            {error === "invalid" ? (
              <div className="mt-5 rounded-md border border-red-200 bg-red-50 p-3 text-[14px] text-red-900">
                Please check your details and make sure you&rsquo;re booking up to four bins.
              </div>
            ) : null}

            {error === "rate-limit" ? (
              <div className="mt-5 rounded-md border border-red-200 bg-red-50 p-3 text-[14px] text-red-900">
                Too many booking attempts. Please wait a few minutes before trying again.
              </div>
            ) : null}

            <form action={submitBooking} className="mt-7 space-y-4">
              <input type="hidden" name="postcode" value={postcode} />
              <input type="hidden" name="general" value={counts.general} />
              <input type="hidden" name="recycling" value={counts.recycling} />
              <input type="hidden" name="garden" value={counts.garden} />
              <input type="hidden" name="food" value={counts.food} />
              <AntiSpamFields />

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

              <Field
                id="address"
                name="address"
                label="Address"
                hint={`Postcode ${postcode || "-"} (we'll match this to your bin collection)`}
                autoComplete="street-address"
                required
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

              <div className="pt-2 flex items-center justify-between gap-3">
                <Link
                  href={{ pathname: "/book/bins", query: { postcode, ...counts } }}
                  className="text-[14px] text-(--brand-forest-deep)/65 hover:text-(--brand-forest-deep)"
                >
                  ← Back
                </Link>
                <SubmitButton pendingLabel="Sending…">
                  Confirm booking <span aria-hidden>→</span>
                </SubmitButton>
              </div>
            </form>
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
                <Row label="Cadence" value={site.pricing.cadence} />
              </dl>

              <div className="mt-5 pt-5 border-t border-black/10 flex items-baseline justify-between">
                <span className="text-[14px] text-(--brand-forest-deep)/70">
                  Total per visit
                </span>
                <span className="text-[1.6rem] font-semibold text-(--brand-forest-deep) leading-none">
                  £{total}
                </span>
              </div>

              <p className="mt-3 text-[12.5px] text-(--brand-forest-deep)/55">
                No card needed today. You&rsquo;ll get an email with your collection day before the first clean.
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
}: {
  id: string;
  name: string;
  label: string;
  type?: string;
  autoComplete?: string;
  required?: boolean;
  hint?: string;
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
        className="w-full rounded-md border border-black/20 px-3.5 py-3 text-[15px] outline-none focus:border-(--brand-forest-deep) bg-white"
      />
      {hint ? (
        <p className="mt-1.5 text-[12.5px] text-(--brand-forest-deep)/55">{hint}</p>
      ) : null}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="text-(--brand-forest-deep)/65">{label}</dt>
      <dd className="text-right text-(--brand-forest-deep)">{value}</dd>
    </div>
  );
}
