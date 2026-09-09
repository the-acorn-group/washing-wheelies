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
import { MessageCustomerEmail } from "@/emails/message-customer";
import { MessageInternalEmail } from "@/emails/message-internal";
import { WaitlistInternalEmail } from "@/emails/waitlist-internal";
import { ResetPasswordEmail } from "@/emails/reset-password";
import { ResumeBookingEmail } from "@/emails/resume-booking";
import { QuoteEmail } from "@/emails/quote";

// Resend. RESEND_API_KEY is the credential; the sender domain has to be
// verified in the Resend dashboard (which is where the SPF/DKIM records come
// from). Without the key every send is a logged no-op, so the forms still work
// on a fresh checkout with no secrets.
const apiKey = process.env.RESEND_API_KEY;
// Reading a received email back is a different permission from sending one: a
// sending-only key gets 401 restricted_api_key on GET /emails/receiving/{id},
// which is the inbound webhook's whole job. So the webhook carries its own key
// and RESEND_API_KEY can stay narrow. One full-access key for both still works:
// leave this blank and the webhook falls back to RESEND_API_KEY.
const inboundApiKey = process.env.RESEND_INBOUND_API_KEY || apiKey;
const fromAddress = `${site.name} <${site.email}>`;
const notifyAddress = site.email;

const resend = apiKey ? new Resend(apiKey) : null;
const inboundResend = !inboundApiKey
  ? null
  : inboundApiKey === apiKey
    ? resend
    : new Resend(inboundApiKey);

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

/**
 * The raw client, for the inbound webhook in lib/inbound.ts: verifying a
 * signature and fetching a received email's body are the two things it needs
 * that aren't a send. Keyed by RESEND_INBOUND_API_KEY where that is set, since
 * the fetch is a read and wants a full-access key. Null when neither key is.
 */
export function inboundClient(): Resend | null {
  return inboundResend;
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
      react: BookingInternalEmail({
        ...input,
        reference: input.ref,
        crmUrl: crmUrl(input.customerId),
      }),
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
  if (notConfigured()) return;

  const sends = await Promise.all([
    input.email
      ? send({
          to: input.email,
          subject: `Your enquiry · ${input.ref}`,
          react: CommercialCustomerEmail({ ...input, reference: input.ref }),
        })
      : Promise.resolve(null),
    send({
      to: notifyAddress,
      replyTo: input.email || undefined,
      subject: `Commercial enquiry · ${input.ref} · ${input.businessName || "no business name"}`,
      react: CommercialInternalEmail({
        ...input,
        reference: input.ref,
        crmUrl: crmUrl(input.customerId),
      }),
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
  if (notConfigured()) return;

  const sends = await Promise.all([
    input.email
      ? send({
          to: input.email,
          subject: `We've got your message · ${input.ref}`,
          react: ContactCustomerEmail({ reference: input.ref, name: input.name }),
        })
      : Promise.resolve(null),
    send({
      to: notifyAddress,
      replyTo: input.email || undefined,
      subject: `Contact message · ${input.ref} · ${input.subject || "General"}`,
      react: ContactInternalEmail({
        ...input,
        reference: input.ref,
        crmUrl: crmUrl(input.customerId),
      }),
    }),
  ]);

  for (const result of sends) {
    if (result?.error) console.error("[email] contact send failed", result.error);
  }
}

// --- Two-way messaging ------------------------------------------------------
// The admin's side of a conversation (see lib/messages.ts). This one returns
// the send result rather than swallowing it: the message is only recorded once
// the email is away, so the caller has to know whether it went.

export async function sendCustomerMessage(input: {
  to: string;
  name: string;
  ref: string;
  body: string;
  fromName: string;
  /** Per-thread reply address, when inbound email is set up. */
  replyTo?: string;
  /** Tokenised reply page, always present as the fallback route back. */
  replyUrl: string;
}) {
  if (notConfigured()) return null;

  return send({
    to: input.to,
    // Stable across the thread so mail clients group the conversation.
    subject: input.ref ? `${site.name} · ${input.ref}` : `Message from ${site.name}`,
    replyTo: input.replyTo,
    react: MessageCustomerEmail({
      body: input.body,
      // First name only: the whole name in a greeting reads like a form letter.
      name: input.name.split(" ")[0] ?? "",
      fromName: input.fromName,
      replyUrl: input.replyUrl,
      canReplyByEmail: Boolean(input.replyTo),
    }),
  });
}

/** Tell the owner a reply landed. Reply-To is the customer, so answering from
 *  the mailbox works even when they're nowhere near the admin panel. */
export async function sendInboundAlert(input: {
  name: string;
  email: string;
  body: string;
  crmUrl?: string | null;
}) {
  if (notConfigured()) return;

  const result = await send({
    to: notifyAddress,
    replyTo: input.email || undefined,
    subject: `Reply from ${input.name}`,
    react: MessageInternalEmail(input),
  });

  if (result?.error) console.error("[email] inbound alert send failed", result.error);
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

export async function sendPasswordResetEmail(input: { to: string; name: string; url: string }) {
  if (!resend) {
    // Dev convenience: surface the link so the flow can be completed locally.
    console.warn(`[email] RESEND_API_KEY not set, password reset link for ${input.to}:`);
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

export async function sendWaitlistEmail(
  email: string,
  postcode: string,
  customerId?: number | null,
) {
  if (notConfigured()) return;
  if (!email) return;

  const result = await send({
    to: notifyAddress,
    replyTo: email,
    subject: `Waitlist · ${postcode || "no postcode"}`,
    react: WaitlistInternalEmail({ email, postcode, crmUrl: crmUrl(customerId) }),
  });

  if (result?.error) console.error("[email] waitlist send failed", result.error);
}
