import Link from "next/link";
import { redirect } from "next/navigation";
import { Progress } from "../_components/progress";
import { site } from "@/lib/site";
import { sendBookingEmails } from "@/lib/email";

function clampInt(value: string | undefined, max = 4) {
  const n = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(max, n);
}

function parsePrice(p: string) {
  return Number.parseInt(p.replace(/[^\d]/g, ""), 10);
}

function perClean(perBin: number, bins: number) {
  if (bins <= 0) return 0;
  const discount = Math.max(0, bins - 1) * 2;
  return bins * perBin - discount;
}

function makeRef() {
  const part = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `WW-${part}`;
}

async function submitBooking(formData: FormData) {
  "use server";
  const ref = makeRef();

  const postcode = String(formData.get("postcode") ?? "").trim();
  const planSlug = String(formData.get("plan") ?? "");
  const bins = {
    general: clampInt(String(formData.get("general") ?? "0")),
    recycling: clampInt(String(formData.get("recycling") ?? "0")),
    garden: clampInt(String(formData.get("garden") ?? "0")),
    food: clampInt(String(formData.get("food") ?? "0")),
  };
  const totalBins = bins.general + bins.recycling + bins.garden + bins.food;
  const plan =
    site.plans.find((p) => p.name.toLowerCase() === planSlug) ?? site.plans[1];
  const totalPerClean = perClean(parsePrice(plan.price), totalBins);

  const firstName = String(formData.get("firstName") ?? "").trim();
  const lastName = String(formData.get("lastName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();

  try {
    await sendBookingEmails({
      ref,
      firstName,
      lastName,
      email,
      phone,
      address,
      notes,
      postcode,
      planName: plan.name,
      planCadence: plan.cadence,
      bins,
      totalPerClean,
    });
  } catch (err) {
    console.error("[booking] email send failed", err);
  }

  const params = new URLSearchParams({
    ref,
    postcode,
    plan: plan.name.toLowerCase(),
    general: String(bins.general),
    recycling: String(bins.recycling),
    garden: String(bins.garden),
    food: String(bins.food),
    firstName,
  });
  redirect(`/book/done?${params.toString()}`);
}

export default async function BookStep4({
  searchParams,
}: {
  searchParams: Promise<{
    postcode?: string;
    general?: string;
    recycling?: string;
    garden?: string;
    food?: string;
    plan?: string;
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
  const planSlug = params.plan ?? "quarterly";
  const plan = site.plans.find((p) => p.name.toLowerCase() === planSlug) ?? site.plans[1];
  const total = perClean(parsePrice(plan.price), totalBins);

  return (
    <>
      <Progress current={4} />
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-5 py-12 md:py-16 grid gap-10 md:grid-cols-5">
          <div className="md:col-span-3">
            <h1 className="text-[1.9rem] md:text-[2.3rem] leading-tight font-semibold tracking-tight">
              Last bit — your details
            </h1>
            <p className="mt-3 text-[16px] text-[var(--brand-forest-deep)]/75">
              We&rsquo;ll send a confirmation with your collection day and a link to manage your booking.
            </p>

            <form action={submitBooking} className="mt-7 space-y-4">
              <input type="hidden" name="postcode" value={postcode} />
              <input type="hidden" name="plan" value={plan.name.toLowerCase()} />
              <input type="hidden" name="general" value={counts.general} />
              <input type="hidden" name="recycling" value={counts.recycling} />
              <input type="hidden" name="garden" value={counts.garden} />
              <input type="hidden" name="food" value={counts.food} />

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
                hint={`Postcode ${postcode || "—"} (we'll match this to your bin collection)`}
                autoComplete="street-address"
                required
              />

              <div>
                <label
                  htmlFor="notes"
                  className="block text-[14px] font-medium text-[var(--brand-forest-deep)]/70 mb-2"
                >
                  Access notes <span className="font-normal text-[var(--brand-forest-deep)]/50">(optional)</span>
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  rows={3}
                  placeholder="e.g. side gate code, where the bins live, dogs in the garden…"
                  className="w-full rounded-md border border-black/20 px-3.5 py-3 text-[15px] outline-none focus:border-[var(--brand-forest-deep)] bg-white resize-y"
                />
              </div>

              <p className="pt-2 text-[12.5px] text-[var(--brand-forest-deep)]/55">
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
                  href={{
                    pathname: "/book/plan",
                    query: { postcode, ...counts, plan: planSlug },
                  }}
                  className="text-[14px] text-[var(--brand-forest-deep)]/65 hover:text-[var(--brand-forest-deep)]"
                >
                  ← Back
                </Link>
                <button
                  type="submit"
                  className="rounded-md bg-[var(--brand-forest-deep)] text-white px-6 py-3 text-[15px] font-medium hover:bg-black"
                >
                  Confirm booking <span aria-hidden>→</span>
                </button>
              </div>
            </form>
          </div>

          <aside className="md:col-span-2">
            <div className="md:sticky md:top-6 rounded-md border border-black/10 bg-[var(--brand-cream-soft)] p-5">
              <p className="text-[13px] font-medium uppercase tracking-wider text-[var(--brand-forest-deep)]/60">
                Your booking
              </p>

              <dl className="mt-4 space-y-3 text-[14.5px]">
                <Row label="Postcode" value={postcode || "—"} />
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
                      .join(", ") || "—"
                  }
                />
                <Row label="Plan" value={`${plan.name} (${plan.cadence})`} />
              </dl>

              <div className="mt-5 pt-5 border-t border-black/10 flex items-baseline justify-between">
                <span className="text-[14px] text-[var(--brand-forest-deep)]/70">
                  Total per clean
                </span>
                <span className="text-[1.6rem] font-semibold text-[var(--brand-forest-deep)] leading-none">
                  £{total}
                </span>
              </div>

              <p className="mt-3 text-[12.5px] text-[var(--brand-forest-deep)]/55">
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
        className="block text-[14px] font-medium text-[var(--brand-forest-deep)]/70 mb-2"
      >
        {label}
        {!required && (
          <span className="font-normal text-[var(--brand-forest-deep)]/50"> (optional)</span>
        )}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        autoComplete={autoComplete}
        required={required}
        className="w-full rounded-md border border-black/20 px-3.5 py-3 text-[15px] outline-none focus:border-[var(--brand-forest-deep)] bg-white"
      />
      {hint && <p className="mt-1.5 text-[12.5px] text-[var(--brand-forest-deep)]/55">{hint}</p>}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-[var(--brand-forest-deep)]/60">{label}</dt>
      <dd className="font-medium text-[var(--brand-forest-deep)] text-right">{value}</dd>
    </div>
  );
}
