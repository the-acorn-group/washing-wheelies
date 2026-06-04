import Link from "next/link";
import { redirect } from "next/navigation";
import { site } from "@/lib/site";
import { sendContactMessage } from "@/lib/email";
import { SiteHeader } from "../_components/site-header";
import { SiteFooter } from "../_components/site-footer";
import { Reveal } from "../_components/reveal";

export const metadata = {
  title: "Contact",
  description:
    "Get in touch with Washing Wheelies. General enquiries, feedback, press and partnerships.",
};

function makeRef() {
  const part = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `MSG-${part}`;
}

async function submitContact(formData: FormData) {
  "use server";
  const ref = makeRef();

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const subject = String(formData.get("subject") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();

  try {
    await sendContactMessage({ ref, name, email, phone, subject, message });
  } catch (err) {
    console.error("[contact] email send failed", err);
  }

  const params = new URLSearchParams({ ref, name });
  redirect(`/contact/sent?${params.toString()}`);
}

const SUBJECTS = [
  "General enquiry",
  "Booking question",
  "Feedback or complaint",
  "Press / PR",
  "Partnership",
  "Other",
];

export default function Contact() {
  return (
    <div className="bg-white text-[var(--brand-forest-deep)]">
      <SiteHeader />

      <section className="border-b border-black/10 bg-[var(--brand-cream-soft)]">
        <div className="mx-auto max-w-3xl px-5 py-14 md:py-20">
          <p className="text-[13px] font-medium uppercase tracking-wider text-[var(--brand-forest-deep)]/55">
            Contact
          </p>
          <h1 className="mt-3 text-[2.2rem] md:text-[3rem] leading-[1.05] font-semibold tracking-tight">
            Drop us a line
          </h1>
          <p className="mt-4 text-[1.05rem] md:text-[1.15rem] leading-relaxed text-[var(--brand-forest-deep)]/75 max-w-xl">
            For a clean, the fastest route is to{" "}
            <Link href="/book" className="underline">
              start a booking
            </Link>
            . For everything else, this form reaches us directly.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-[15px] text-[var(--brand-forest-deep)]/75">
            <a href={site.phoneHref} className="hover:text-[var(--brand-forest-deep)]">
              {site.phone}
            </a>
            <a href={site.emailHref} className="hover:text-[var(--brand-forest-deep)]">
              {site.email}
            </a>
            <span>{site.hours}</span>
          </div>
        </div>
      </section>

      <section>
        <div className="mx-auto max-w-2xl px-5 py-14 md:py-20">
          <Reveal>
            <form action={submitContact} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="name" name="name" label="Your name" autoComplete="name" required />
                <Field id="email" name="email" type="email" label="Email" autoComplete="email" required />
              </div>

              <Field
                id="phone"
                name="phone"
                type="tel"
                label="Phone"
                autoComplete="tel"
              />

              <div>
                <label
                  htmlFor="subject"
                  className="block text-[14px] font-medium text-[var(--brand-forest-deep)]/70 mb-2"
                >
                  What's it about
                </label>
                <select
                  id="subject"
                  name="subject"
                  defaultValue=""
                  required
                  className="w-full rounded-md border border-black/20 px-3.5 py-3 text-[15px] outline-none focus:border-[var(--brand-forest-deep)] bg-white"
                >
                  <option value="" disabled>
                    Select…
                  </option>
                  {SUBJECTS.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="message"
                  className="block text-[14px] font-medium text-[var(--brand-forest-deep)]/70 mb-2"
                >
                  Message
                </label>
                <textarea
                  id="message"
                  name="message"
                  rows={6}
                  required
                  placeholder="What can we help with?"
                  className="w-full rounded-md border border-black/20 px-3.5 py-3 text-[15px] outline-none focus:border-[var(--brand-forest-deep)] bg-white resize-y"
                />
              </div>

              <p className="pt-2 text-[12.5px] text-[var(--brand-forest-deep)]/55">
                By submitting you agree to our{" "}
                <Link href="/privacy" className="underline" target="_blank">
                  privacy policy
                </Link>
                .
              </p>

              <div className="pt-2">
                <button
                  type="submit"
                  className="rounded-md bg-[var(--brand-forest-deep)] text-white px-6 py-3 text-[15px] font-medium hover:bg-black"
                >
                  Send message <span aria-hidden>→</span>
                </button>
              </div>
            </form>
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
}: {
  id: string;
  name: string;
  label: string;
  type?: string;
  autoComplete?: string;
  required?: boolean;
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
    </div>
  );
}
