import "server-only";

import type { ReactElement } from "react";
import { render } from "react-email";
import { Resend } from "resend";
import { site } from "./site";
import { BookingCustomerEmail } from "@/emails/booking-customer";
import { BookingInternalEmail } from "@/emails/booking-internal";
import { CommercialCustomerEmail } from "@/emails/commercial-customer";
import { CommercialInternalEmail } from "@/emails/commercial-internal";
import { ContactCustomerEmail } from "@/emails/contact-customer";
import { ContactInternalEmail } from "@/emails/contact-internal";
import { WaitlistInternalEmail } from "@/emails/waitlist-internal";
import { ResumeBookingEmail } from "@/emails/resume-booking";
import { QuoteEmail } from "@/emails/quote";

// Resend. RESEND_API_KEY is the credential; the sender domain has to be
// verified in the Resend dashboard (which is where the SPF/DKIM records come
// from). Without the key every send is a logged no-op, so the forms still work
// on a fresh checkout with no secrets.
const apiKey = process.env.RESEND_API_KEY;
const fromAddress = `${site.name} <${site.email}>`;
const notifyAddress = site.email;

const resend = apiKey ? new Resend(apiKey) : null;

function notConfigured() {
  if (!resend) console.warn("[email] RESEND_API_KEY not set, skipping send");
  return !resend;
}

type SendOptions = {
  to: string;
  subject: string;
  replyTo?: string;
} & ({ react: ReactElement; html?: never; text?: never } | { react?: never; html: string; text: string });

/**
 * Every call site expects a `{ error }` result rather than a throw: a failed
 * notification must never take down the booking action that triggered it.
 * Resend already returns `{ data, error }` for API-level failures, so this
 * only has to catch the transport ones (DNS, timeouts) and normalise both into
 * the same shape.
 *
 * Templates are rendered to HTML *and* plain text here rather than handing
 * Resend the React element: sending both parts helps deliverability, and
 * Resend's own renderer only produces the HTML half.
 */
async function send({ to, subject, replyTo, react, html, text }: SendOptions) {
  if (!resend) return null;

  try {
    const [bodyHtml, bodyText] = react
      ? await Promise.all([render(react), render(react, { plainText: true })])
      : [html, text];

    const { data, error } = await resend.emails.send({
      from: fromAddress,
      to,
      subject,
      replyTo,
      html: bodyHtml,
      text: bodyText,
    });
    return { messageId: data?.id ?? null, error };
  } catch (error) {
    return { messageId: null, error };
  }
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
};

/**
 * The booking's own confirmation and the owner's copy. Only for a booking
 * Packed Day did not take: when it does, it sends the customer a confirmation
 * in their message thread and alerts the business itself, so these would be
 * the second of each.
 */
export async function sendBookingEmails(input: BookingEmailInput) {
  if (notConfigured()) return;

  const sends = await Promise.all([
    input.email
      ? send({
          to: input.email,
          subject: `Your booking is pending · ${input.ref}`,
          react: BookingCustomerEmail({
            reference: input.ref,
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
      react: BookingInternalEmail({ ...input, reference: input.ref }),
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
};

/**
 * The customer's acknowledgement, which Packed Day does not send for an
 * enquiry, and the owner's copy when `notifyUs` -- that is, when Packed Day
 * did not take it and so has not alerted the business.
 */
export async function sendCommercialEnquiry(input: CommercialEnquiryInput, notifyUs: boolean) {
  if (notConfigured()) return;

  const sends = await Promise.all([
    input.email
      ? send({
          to: input.email,
          subject: `Your enquiry · ${input.ref}`,
          react: CommercialCustomerEmail({ ...input, reference: input.ref }),
        })
      : Promise.resolve(null),
    notifyUs
      ? send({
          to: notifyAddress,
          replyTo: input.email || undefined,
          subject: `Commercial enquiry · ${input.ref} · ${input.businessName || "no business name"}`,
          react: CommercialInternalEmail({ ...input, reference: input.ref }),
        })
      : Promise.resolve(null),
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
};

/** As sendCommercialEnquiry: the acknowledgement always, our copy on fallback. */
export async function sendContactMessage(input: ContactMessageInput, notifyUs: boolean) {
  if (notConfigured()) return;

  const sends = await Promise.all([
    input.email
      ? send({
          to: input.email,
          subject: `We've got your message · ${input.ref}`,
          react: ContactCustomerEmail({ reference: input.ref, name: input.name }),
        })
      : Promise.resolve(null),
    notifyUs
      ? send({
          to: notifyAddress,
          replyTo: input.email || undefined,
          subject: `Contact message · ${input.ref} · ${input.subject || "General"}`,
          react: ContactInternalEmail({ ...input, reference: input.ref }),
        })
      : Promise.resolve(null),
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
  if (notConfigured()) return;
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

export async function sendQuoteEmail(input: {
  to: string;
  url: string;
  postcode: string;
  plan: "monthly" | "one-off";
  bins: { general: number; recycling: number; garden: number; food: number };
  totalPerClean: number;
}) {
  if (notConfigured()) return;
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

export async function sendResumeLink(input: { to: string; url: string; postcode: string }) {
  if (notConfigured()) return;
  if (!input.to) return;

  const result = await send({
    to: input.to,
    subject: "Finish your Washing Wheelies booking",
    react: ResumeBookingEmail({ url: input.url, postcode: input.postcode }),
  });

  if (result?.error) console.error("[email] resume link send failed", result.error);
}

/** The owner's copy of a waitlist signup, for one Packed Day did not take. */
export async function sendWaitlistEmail(email: string, postcode: string) {
  if (notConfigured()) return;
  if (!email) return;

  const result = await send({
    to: notifyAddress,
    replyTo: email,
    subject: `Waitlist · ${postcode || "no postcode"}`,
    react: WaitlistInternalEmail({ email, postcode }),
  });

  if (result?.error) console.error("[email] waitlist send failed", result.error);
}
