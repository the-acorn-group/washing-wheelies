import { env } from "cloudflare:workers";
import type { ReactElement } from "react";
import { render } from "react-email";
import { site } from "./site";
import { BookingCustomerEmail } from "@/emails/booking-customer";
import { BookingInternalEmail } from "@/emails/booking-internal";
import { CommercialCustomerEmail } from "@/emails/commercial-customer";
import { CommercialInternalEmail } from "@/emails/commercial-internal";
import { ContactCustomerEmail } from "@/emails/contact-customer";
import { ContactInternalEmail } from "@/emails/contact-internal";
import { WaitlistInternalEmail } from "@/emails/waitlist-internal";
import { ResetPasswordEmail } from "@/emails/reset-password";
import { ResumeBookingEmail } from "@/emails/resume-booking";
import { QuoteEmail } from "@/emails/quote";

// Cloudflare Email Service. The `EMAIL` binding (wrangler.jsonc) *is* the
// credential, there's no API key to configure. Absent binding = unconfigured,
// same silent-skip behaviour the Resend key used to give us.
const mailer = env.EMAIL ?? null;
const fromAddress = { name: site.name, email: site.email };
const notifyAddress = site.email;

function notConfigured() {
  if (!mailer) console.warn("[email] EMAIL binding not available, skipping send");
  return !mailer;
}

type SendOptions = {
  to: string;
  subject: string;
  replyTo?: string;
} & ({ react: ReactElement; html?: never; text?: never } | { react?: never; html: string; text: string });

/**
 * Every call site predates the move off Resend and expects a `{ error }` result
 * rather than a throw, so keep that contract: the binding throws (with a `code`
 * like E_SENDER_NOT_VERIFIED or E_RATE_LIMIT_EXCEEDED) and we turn that back
 * into a value. A failed notification must never take down the booking action
 * that triggered it.
 *
 * Templates are rendered to HTML *and* plain text here. Sending both parts
 * helps deliverability, and doing it ourselves sidesteps any provider-side
 * renderer reaching for Node internals that aren't available on Workers.
 */
async function send({ to, subject, replyTo, react, html, text }: SendOptions) {
  if (!mailer) return null;

  try {
    const [bodyHtml, bodyText] = react
      ? await Promise.all([render(react), render(react, { plainText: true })])
      : [html, text];

    const { messageId } = await mailer.send({
      from: fromAddress,
      to,
      subject,
      replyTo,
      html: bodyHtml,
      text: bodyText,
    });
    return { messageId, error: null };
  } catch (error) {
    return { messageId: null, error };
  }
}

// Deep link into the admin CRM for internal notification emails.
function crmUrl(customerId: number | null | undefined): string | null {
  return customerId ? `${site.url}/admin/customers/${customerId}` : null;
}

export type BookingEmailInput = {
  ref: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  notes: string;
  postcode: string;
  plan: "monthly" | "one-off";
  bins: { general: number; recycling: number; garden: number; food: number };
  totalPerClean: number;
  collectionDay?: string;
  customerId?: number | null;
};

export async function sendBookingEmails(input: BookingEmailInput) {
  if (notConfigured() || !mailer) return;

  const sends = await Promise.all([
    input.email
      ? send({
          to: input.email,
          subject: `Your booking is pending · ${input.ref}`,
          react: BookingCustomerEmail({
            ref: input.ref,
            firstName: input.firstName,
            postcode: input.postcode,
            plan: input.plan,
            bins: input.bins,
            totalPerClean: input.totalPerClean,
            collectionDay: input.collectionDay,
          }),
        })
      : Promise.resolve(null),
    send({
      to: notifyAddress,
      replyTo: input.email || undefined,
      subject: `New booking · ${input.ref} · ${input.postcode} · ${
        input.plan === "one-off" ? "one-off" : "4-weekly"
      }`,
      react: BookingInternalEmail({ ...input, crmUrl: crmUrl(input.customerId) }),
    }),
  ]);

  for (const result of sends) {
    if (result?.error) console.error("[email] send failed", result.error);
  }
}

export type CommercialEnquiryInput = {
  ref: string;
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  address: string;
  binSummary: string;
  frequency: string;
  notes: string;
  customerId?: number | null;
};

export async function sendCommercialEnquiry(input: CommercialEnquiryInput) {
  if (notConfigured() || !mailer) return;

  const sends = await Promise.all([
    input.email
      ? send({
          to: input.email,
          subject: `Your enquiry · ${input.ref}`,
          react: CommercialCustomerEmail(input),
        })
      : Promise.resolve(null),
    send({
      to: notifyAddress,
      replyTo: input.email || undefined,
      subject: `Commercial enquiry · ${input.ref} · ${input.businessName || "no business name"}`,
      react: CommercialInternalEmail({ ...input, crmUrl: crmUrl(input.customerId) }),
    }),
  ]);

  for (const result of sends) {
    if (result?.error) console.error("[email] commercial send failed", result.error);
  }
}

export type ContactMessageInput = {
  ref: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  customerId?: number | null;
};

export async function sendContactMessage(input: ContactMessageInput) {
  if (notConfigured() || !mailer) return;

  const sends = await Promise.all([
    input.email
      ? send({
          to: input.email,
          subject: `We've got your message · ${input.ref}`,
          react: ContactCustomerEmail({ ref: input.ref, name: input.name }),
        })
      : Promise.resolve(null),
    send({
      to: notifyAddress,
      replyTo: input.email || undefined,
      subject: `Contact message · ${input.ref} · ${input.subject || "General"}`,
      react: ContactInternalEmail({ ...input, crmUrl: crmUrl(input.customerId) }),
    }),
  ]);

  for (const result of sends) {
    if (result?.error) console.error("[email] contact send failed", result.error);
  }
}

// Internal ops alert when the council bin-day lookup fails its health check.
// Goes to the dev address. Plain text, it's a maintenance notice, not a
// customer email.
const DEV_ALERT_EMAIL = "elliot@reignite.digital";

export async function sendBinDayAlert(broken: { district: string; error?: string }[]) {
  if (notConfigured() || !mailer) return;
  if (!broken.length) return;

  const to = DEV_ALERT_EMAIL;
  const lines = broken.map((b) => `• ${b.district}: ${b.error ?? "unknown error"}`);
  const body = [
    "The bin-day collection lookup failed its health check for:",
    "",
    ...lines,
    "",
    "Bookings still work, the clean-day step falls back to the manual weekday",
    "picker, but the affected council adapter(s) in lib/bin-day.ts likely need",
    "fixing (the council probably changed their site).",
  ].join("\n");

  const result = await send({
    to,
    subject: `Bin-day lookup down · ${broken.length} council${broken.length > 1 ? "s" : ""}`,
    text: body,
    html: `<pre style="font:14px ui-monospace,monospace;white-space:pre-wrap">${body}</pre>`,
  });

  if (result?.error) console.error("[email] bin-day alert send failed", result.error);
}

export async function sendPasswordResetEmail(input: { to: string; name: string; url: string }) {
  if (!mailer) {
    // Dev convenience: surface the link so the flow can be completed locally.
    console.warn(`[email] EMAIL binding not available, password reset link for ${input.to}:`);
    console.warn(`[email] ${input.url}`);
    return;
  }

  const result = await send({
    to: input.to,
    subject: "Reset your admin password",
    react: ResetPasswordEmail({ name: input.name, url: input.url }),
  });

  if (result?.error) console.error("[email] password reset send failed", result.error);
}

export async function sendQuoteEmail(input: {
  to: string;
  url: string;
  postcode: string;
  plan: "monthly" | "one-off";
  bins: { general: number; recycling: number; garden: number; food: number };
  totalPerClean: number;
}) {
  if (notConfigured() || !mailer) return;
  if (!input.to) return;

  const result = await send({
    to: input.to,
    subject: `Your quote · £${input.totalPerClean} per clean`,
    react: QuoteEmail({
      url: input.url,
      postcode: input.postcode,
      plan: input.plan,
      bins: input.bins,
      totalPerClean: input.totalPerClean,
    }),
  });

  if (result?.error) console.error("[email] quote send failed", result.error);
}

export async function sendResumeLink(input: {
  to: string;
  url: string;
  postcode: string;
}) {
  if (notConfigured() || !mailer) return;
  if (!input.to) return;

  const result = await send({
    to: input.to,
    subject: "Finish your Washing Wheelies booking",
    react: ResumeBookingEmail({ url: input.url, postcode: input.postcode }),
  });

  if (result?.error) console.error("[email] resume link send failed", result.error);
}

export async function sendWaitlistEmail(
  email: string,
  postcode: string,
  customerId?: number | null,
) {
  if (notConfigured() || !mailer) return;
  if (!email) return;

  const result = await send({
    to: notifyAddress,
    replyTo: email,
    subject: `Waitlist · ${postcode || "no postcode"}`,
    react: WaitlistInternalEmail({ email, postcode, crmUrl: crmUrl(customerId) }),
  });

  if (result?.error) console.error("[email] waitlist send failed", result.error);
}
