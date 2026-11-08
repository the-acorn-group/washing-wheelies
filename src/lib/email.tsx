import type { ReactElement } from "react";
import { render } from "react-email";
import { Resend } from "resend";
import { site } from "./site";
import { CommercialCustomerEmail } from "@/emails/commercial-customer";
import { CommercialInternalEmail } from "@/emails/commercial-internal";
import { ContactCustomerEmail } from "@/emails/contact-customer";
import { ContactInternalEmail } from "@/emails/contact-internal";
import { WaitlistInternalEmail } from "@/emails/waitlist-internal";

// Resend. RESEND_API_KEY is the credential; the sender domain has to be
// verified in the Resend dashboard (which is where the SPF/DKIM records come
// from). Without the key every send is a logged no-op, so the forms still work
// on a fresh checkout with no secrets.
//
// The key is read per send rather than at import, as in lib/packed-day.ts: on
// Workers, process.env is filled from the Worker's secrets.
const fromAddress = `${site.name} <${site.email}>`;
const notifyAddress = site.email;

function client() {
  const apiKey = process.env.RESEND_API_KEY;
  return apiKey ? new Resend(apiKey) : null;
}

function notConfigured() {
  const missing = !process.env.RESEND_API_KEY;
  if (missing) console.warn("[email] RESEND_API_KEY not set, skipping send");
  return missing;
}

type SendOptions = {
  to: string;
  subject: string;
  replyTo?: string;
} & ({ react: ReactElement; html?: never; text?: never } | { react?: never; html: string; text: string });

/**
 * Every call site expects a `{ error }` result rather than a throw: a failed
 * notification must never take down the form action that triggered it.
 * Resend already returns `{ data, error }` for API-level failures, so this
 * only has to catch the transport ones (DNS, timeouts) and normalise both into
 * the same shape.
 *
 * Templates are rendered to HTML *and* plain text here rather than handing
 * Resend the React element: sending both parts helps deliverability, and
 * Resend's own renderer only produces the HTML half.
 */
async function send({ to, subject, replyTo, react, html, text }: SendOptions) {
  const resend = client();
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
