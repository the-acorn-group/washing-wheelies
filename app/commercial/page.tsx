import Link from "next/link";
import { redirect } from "next/navigation";
import { site } from "@/lib/site";
import { sendCommercialEnquiry } from "@/lib/email";
import { commercialPageGraph } from "@/lib/structured-data";
import { consumeRateLimit } from "@/lib/rate-limit";
import { storeLeadSubmission } from "@/lib/lead-store";
import { requestFingerprint, trackServerEvent } from "@/lib/tracking";
import { isSpamSubmission, validateCommercial } from "@/lib/submissions";
import { SiteHeader } from "../_components/site-header";
import { SiteFooter } from "../_components/site-footer";
import { JsonLd } from "../_components/json-ld";
import { Reveal } from "../_components/reveal";
import { SubmitButton } from "../_components/submit-button";
import { AntiSpamFields } from "../_components/anti-spam-fields";
import { FunnelTracker } from "../_components/funnel-tracker";

export const metadata = {
  title: "Commercial bin cleaning",
  description:
    "Scheduled wheelie bin cleaning for pubs, cafés, schools, care homes and offices across Berkshire, Hampshire and Surrey.",
};

function makeRef() {
  const part = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `COM-${part}`;
}

async function submitEnquiry(formData: FormData) {
  "use server";

  const website = String(formData.get("website") ?? "");

  if (isSpamSubmission(website)) {
    redirect(`/commercial/sent?${new URLSearchParams({ ref: makeRef(), contactName: "there" }).toString()}`);
  }

  const { sourceIp, userAgent } = await requestFingerprint();
  const limited = consumeRateLimit(`commercial:${sourceIp}`, { max: 8, windowMs: 10 * 60_000 });
  if (!limited.allowed) {
    redirect("/commercial?error=rate-limit#quote");
  }

  const valid = validateCommercial({
    businessName: String(formData.get("businessName") ?? ""),
    contactName: String(formData.get("contactName") ?? ""),
    email: String(formData.get("email") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    address: String(formData.get("address") ?? ""),
    binSummary: String(formData.get("binSummary") ?? ""),
    frequency: String(formData.get("frequency") ?? ""),
    notes: String(formData.get("notes") ?? ""),
  });

  if (!valid.ok) {
    redirect("/commercial?error=invalid#quote");
  }

  const ref = makeRef();

  await storeLeadSubmission({
    leadType: "commercial",
    ref,
    email: valid.data.email,
    sourceIp,
    userAgent,
    payload: valid.data,
  });

  try {
    await sendCommercialEnquiry({
      ref,
      businessName: valid.data.businessName,
      contactName: valid.data.contactName,
      email: valid.data.email,
      phone: valid.data.phone,
      address: valid.data.address,
      binSummary: valid.data.binSummary,
      frequency: valid.data.frequency,
      notes: valid.data.notes,
    });
  } catch (err) {
    console.error("[commercial] email send failed", err);
  }

  await trackServerEvent("commercial_enquiry_submitted", {
    ref,
    frequency: valid.data.frequency,
  });

  const params = new URLSearchParams({
    ref,
    contactName: valid.data.contactName,
  });
  redirect(`/commercial/sent?${params.toString()}`);
}

const sectors = [
  {
    title: "Pubs & restaurants",
    body: "General waste, glass and food bins kept clean, with EHO-ready paperwork after every visit.",
  },
  {
    title: "Cafés & food trucks",
    body: "Smaller fleets, tight turnaround. We work around your service hours.",
  },
  {
    title: "Schools & care homes",
    body: "Discreet visits outside teaching hours or before residents are up. Liability cover included.",
  },
  {
    title: "Offices & retail",
    body: "Mixed recycling, general waste and confidential waste bins on a fixed monthly rota.",
  },
];

const handles = [
  "240L household bins (multi-bin sites)",
  "660L and 1100L Eurobins",
  "Food waste caddies and bins",
  "Mixed recycling Eurobins",
  "One-off deep cleans before an EHO inspection",
];

const benefits = [
  ["Scheduled rota", "Cleans aligned to your collection day, every fortnight or month. Your choice."],
  ["EHO-ready paperwork", "A simple cleaning log emailed after each visit. Print it, file it, show the inspector."],
  ["Monthly VAT invoicing", "One invoice a month, on direct debit or BACS. No per-clean admin."],
  ["Public liability cover", "£5m public liability. Certificate available on request."],
  ["Single point of contact", "One number to call. We know your site, your bins and your routine."],
  ["Multi-site discounts", "Running more than one location? Talk to us about a group rate."],
];

const steps = [
  { n: "1", title: "Quick site visit or call", body: "We pop in, count your bins, agree what needs cleaning and how often." },
  { n: "2", title: "Agree a rota and a price", body: "Fixed monthly price, no surprises. We work around your collection day." },
  { n: "3", title: "Clean to schedule, invoice monthly", body: "We show up, do the work, send paperwork. You get one invoice a month." },
];

const faqs = [
  {
    q: "Do you handle food waste bins?",
    a: "Yes. Separate run, dedicated equipment, and a deep clean with food-safe sanitiser. We can do this on its own or as part of a wider rota.",
  },
  {
    q: "Can you work outside opening hours?",
    a: "Most commercial cleans happen early morning or late evening so we&rsquo;re not in the way. Tell us when works and we&rsquo;ll fit around it.",
  },
  {
    q: "What does the EHO paperwork look like?",
    a: "A simple cleaning log (date, time, bins serviced, products used, who signed off) emailed as a PDF after every visit. Inspectors are happy with it.",
  },
  {
    q: "Do you do one-off cleans?",
    a: "Yes. Often handy before an inspection, after a major event, or when you take on a new site. No subscription needed.",
  },
];

export default async function CommercialLanding({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const error = params.error ?? "";
  return (
    <div className="bg-white text-(--brand-forest-deep)">
      <FunnelTracker event="commercial_page_viewed" />
      <JsonLd data={commercialPageGraph()} />
      <SiteHeader />

      <section className="border-b border-white/10 bg-[#006938] text-white">
        <div className="mx-auto max-w-5xl px-5 py-16 md:py-24">
          <p className="text-[13px] font-medium uppercase tracking-wider text-white/60">
            Commercial
          </p>
          <h1 className="mt-3 text-[2.4rem] md:text-[3.4rem] leading-[1.05] font-semibold tracking-tight max-w-3xl">
            Wheelie bin cleaning for businesses in Berks, Hants & Surrey.
          </h1>
          <p className="mt-5 text-[1.1rem] md:text-[1.2rem] leading-relaxed text-white/75 max-w-2xl">
            Scheduled rota, EHO-ready paperwork, one invoice a month. From a single café
            to multi-site pub groups.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="#quote"
              className="rounded-md bg-white text-[#006938] px-6 py-3 text-[15px] font-medium hover:bg-(--brand-cream-soft)"
            >
              Request a quote
            </Link>
            <a
              href={site.phoneHref}
              className="rounded-md border border-white/25 bg-transparent px-6 py-3 text-[15px] font-medium text-white hover:border-white"
            >
              Or call {site.phone}
            </a>
          </div>

          <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-white/80">
            {["240L–1100L Eurobins", "Food caddies", "VAT invoicing", "Public liability"].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <TickAmber />
                {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-b border-black/10">
        <div className="mx-auto max-w-5xl px-5 py-14 md:py-20">
          <Reveal>
            <h2 className="text-[2rem] md:text-[2.5rem] font-semibold tracking-tight">
              Who we work with
            </h2>
          </Reveal>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {sectors.map((s, i) => (
              <Reveal key={s.title} delay={120 + i * 80}>
                <div className="rounded-lg border border-black/10 bg-white p-5">
                  <h3 className="font-semibold text-[17px] text-(--brand-forest-deep)">{s.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-(--brand-forest-deep)/75">{s.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="border-b border-black/10 bg-(--brand-cream-soft)">
        <div className="mx-auto max-w-5xl px-5 py-14 md:py-20 grid gap-10 md:grid-cols-2">
          <Reveal>
            <h2 className="text-[2rem] md:text-[2.5rem] font-semibold tracking-tight">
              What we&rsquo;ll handle
            </h2>
            <p className="mt-3 text-[16px] text-(--brand-forest-deep)/75 max-w-md">
              From small fleets up to multi-bin Eurobin sites. If it&rsquo;s on wheels and needs
              cleaning, we&rsquo;ve got a kit for it.
            </p>
          </Reveal>
          <Reveal delay={120}>
            <ul className="space-y-3 text-[16px] text-(--brand-forest-deep)/85">
              {handles.map((h) => (
                <li key={h} className="flex items-start gap-3">
                  <span className="mt-1.5 shrink-0"><Tick /></span>
                  {h}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      <section className="border-b border-black/10">
        <div className="mx-auto max-w-5xl px-5 py-14 md:py-20">
          <Reveal>
            <h2 className="text-[2rem] md:text-[2.5rem] font-semibold tracking-tight">
              What you get
            </h2>
          </Reveal>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 md:grid-cols-3">
            {benefits.map(([title, body], i) => (
              <Reveal key={title} delay={120 + i * 60}>
                <h3 className="font-semibold text-[16px] text-(--brand-forest-deep)">{title}</h3>
                <p className="mt-2 text-[14.5px] leading-relaxed text-(--brand-forest-deep)/75">
                  {body}
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="border-b border-black/10 bg-(--brand-cream-soft)">
        <div className="mx-auto max-w-5xl px-5 py-14 md:py-20">
          <Reveal>
            <h2 className="text-[2rem] md:text-[2.5rem] font-semibold tracking-tight">
              How it works
            </h2>
          </Reveal>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {steps.map((s, i) => (
              <Reveal key={s.n} delay={120 + i * 100}>
                <div className="flex items-center gap-2 text-(--brand-forest-deep)/60 text-[14px] font-medium">
                  <span className="inline-flex size-6 items-center justify-center rounded-full bg-(--brand-forest-deep) text-white text-[13px]">
                    {s.n}
                  </span>
                  Step {s.n}
                </div>
                <h3 className="mt-3 text-[1.25rem] font-semibold">{s.title}</h3>
                <p className="mt-2 text-[16px] leading-relaxed text-(--brand-forest-deep)/75">
                  {s.body}
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="border-b border-black/10">
        <div className="mx-auto max-w-5xl px-5 py-14 md:py-20">
          <Reveal>
            <figure className="max-w-2xl">
              <div className="text-(--ww-amber-deep) text-[15px]">★★★★★</div>
              <blockquote className="mt-3 text-[1.3rem] md:text-[1.6rem] leading-relaxed text-(--brand-forest-deep)">
                &ldquo;We use them across three of our pub sites. Punctual every time, paperwork is
                spotless for the EHO.&rdquo;
              </blockquote>
              <figcaption className="mt-4 text-[14px] text-(--brand-forest-deep)/60">
                Priya S, pub group, Basingstoke
              </figcaption>
            </figure>
          </Reveal>
        </div>
      </section>

      <section id="quote" className="border-b border-black/10 bg-(--brand-cream-soft) scroll-mt-16">
        <div className="mx-auto max-w-3xl px-5 py-14 md:py-20">
          <Reveal>
            <h2 className="text-[2rem] md:text-[2.5rem] font-semibold tracking-tight">
              Request a quote
            </h2>
            <p className="mt-3 text-[16px] text-(--brand-forest-deep)/75 max-w-2xl">
              Tell us about your site and we&rsquo;ll get back to you within one business day with a
              quote or a follow-up question.
            </p>
          </Reveal>

          {error === "invalid" ? (
            <div className="mt-6 rounded-md border border-red-200 bg-red-50 p-3 text-[14px] text-red-900">
              Please complete all required fields with valid details.
            </div>
          ) : null}

          {error === "rate-limit" ? (
            <div className="mt-6 rounded-md border border-red-200 bg-red-50 p-3 text-[14px] text-red-900">
              Too many quote requests from this network. Please try again shortly.
            </div>
          ) : null}

          <form action={submitEnquiry} className="mt-8 space-y-4">
            <AntiSpamFields />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="businessName" name="businessName" label="Business name" required autoComplete="organization" />
              <Field id="contactName" name="contactName" label="Contact name" required autoComplete="name" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="email" name="email" type="email" label="Email" required autoComplete="email" />
              <Field id="phone" name="phone" type="tel" label="Phone" required autoComplete="tel" />
            </div>

            <Field
              id="address"
              name="address"
              label="Site address"
              hint="Including postcode. For multi-site, list them all or just say so"
              required
              autoComplete="street-address"
            />

            <Field
              id="binSummary"
              name="binSummary"
              label="Bins and sizes"
              hint="e.g. 2× 1100L Eurobins, 1× food caddy"
              required
            />

            <div>
              <label
                htmlFor="frequency"
                className="block text-[14px] font-medium text-(--brand-forest-deep)/70 mb-2"
              >
                How often
              </label>
              <select
                id="frequency"
                name="frequency"
                defaultValue=""
                required
                className="w-full rounded-md border border-black/20 px-3.5 py-3 text-[15px] outline-none focus:border-(--brand-forest-deep) bg-white"
              >
                <option value="" disabled>Select…</option>
                <option>Weekly</option>
                <option>Fortnightly</option>
                <option>Monthly</option>
                <option>One-off</option>
                <option>Not sure, recommend something</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="notes"
                className="block text-[14px] font-medium text-(--brand-forest-deep)/70 mb-2"
              >
                Notes <span className="font-normal text-(--brand-forest-deep)/50">(optional)</span>
              </label>
              <textarea
                id="notes"
                name="notes"
                rows={4}
                placeholder="Access constraints, current arrangements, anything else useful…"
                className="w-full rounded-md border border-black/20 px-3.5 py-3 text-[15px] outline-none focus:border-(--brand-forest-deep) bg-white resize-y"
              />
            </div>

            <p className="pt-2 text-[12.5px] text-(--brand-forest-deep)/55">
              By submitting you agree to our{" "}
              <Link href="/terms" className="underline" target="_blank">terms</Link>{" "}
              and our{" "}
              <Link href="/privacy" className="underline" target="_blank">privacy policy</Link>.
            </p>

            <div className="pt-2">
              <SubmitButton pendingLabel="Sending…">
                Send enquiry <span aria-hidden>→</span>
              </SubmitButton>
            </div>
          </form>
        </div>
      </section>

      <section className="border-b border-black/10">
        <div className="mx-auto max-w-5xl px-5 py-14 md:py-20">
          <Reveal>
            <h2 className="text-[2rem] md:text-[2.5rem] font-semibold tracking-tight">
              Things businesses ask
            </h2>
          </Reveal>
          <Reveal className="mt-6 divide-y divide-black/10 border-y border-black/10 max-w-2xl" delay={120}>
            {faqs.map((f) => (
              <details key={f.q} className="group py-4">
                <summary className="flex cursor-pointer items-start justify-between gap-4 list-none">
                  <span className="text-[17px] font-medium text-(--brand-forest-deep)">{f.q}</span>
                  <span className="text-(--brand-forest-deep)/50 group-open:rotate-45 transition-transform shrink-0">
                    +
                  </span>
                </summary>
                <p className="mt-3 text-[16px] leading-relaxed text-(--brand-forest-deep)/75">
                  {f.a}
                </p>
              </details>
            ))}
          </Reveal>
        </div>
      </section>

      <SiteFooter />
    </div>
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
      {hint && <p className="mt-1.5 text-[12.5px] text-(--brand-forest-deep)/55">{hint}</p>}
    </div>
  );
}

function Tick() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" className="text-(--ww-amber-deep) shrink-0" aria-hidden>
      <path
        d="M3 8.5l3 3 7-7"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function TickAmber() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" className="text-white shrink-0" aria-hidden>
      <path
        d="M3 8.5l3 3 7-7"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
