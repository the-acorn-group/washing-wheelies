import "server-only";
import { Resend } from "resend";
import { site } from "./site";

const apiKey = process.env.RESEND_API_KEY;
const fromAddress = process.env.BOOKING_FROM_EMAIL;
const notifyAddress = process.env.BOOKING_NOTIFY_EMAIL ?? site.email;

const resend = apiKey ? new Resend(apiKey) : null;

function notConfigured() {
  if (!resend) console.warn("[email] RESEND_API_KEY not set — skipping send");
  if (!fromAddress) console.warn("[email] BOOKING_FROM_EMAIL not set — skipping send");
  return !resend || !fromAddress;
}

const FOREST = "#13301f";
const CREAM = "#faf5e6";
const RULE = "#e6dec5";

function shell(title: string, body: string) {
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background:${CREAM};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:${FOREST};">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${CREAM};">
      <tr>
        <td align="center" style="padding:32px 16px;">
          <table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;width:100%;background:#ffffff;border:1px solid ${RULE};">
            <tr>
              <td style="padding:24px 28px;border-bottom:1px solid ${RULE};">
                <p style="margin:0;font-size:13px;font-weight:600;letter-spacing:.05em;text-transform:uppercase;color:${FOREST};">Washing Wheelies</p>
                <p style="margin:4px 0 0 0;font-size:12px;color:#5a6660;">${title}</p>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;font-size:15px;line-height:1.55;">
                ${body}
              </td>
            </tr>
            <tr>
              <td style="padding:18px 28px;border-top:1px solid ${RULE};font-size:12px;color:#5a6660;">
                <a href="${site.emailHref}" style="color:#5a6660;text-decoration:underline;">${site.email}</a>
                &nbsp;·&nbsp;
                <a href="${site.phoneHref}" style="color:#5a6660;text-decoration:underline;">${site.phone}</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function summaryRows(rows: Array<[string, string]>) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${CREAM};border:1px solid ${RULE};margin-top:18px;">
    ${rows
      .map(
        ([k, v]) => `<tr>
          <td style="padding:10px 14px;border-bottom:1px solid ${RULE};font-size:13px;color:#5a6660;width:140px;">${k}</td>
          <td style="padding:10px 14px;border-bottom:1px solid ${RULE};font-size:14px;font-weight:500;color:${FOREST};">${v}</td>
        </tr>`,
      )
      .join("")}
  </table>`;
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
  planName: string;
  planCadence: string;
  bins: { general: number; recycling: number; garden: number };
  totalPerClean: number;
};

function binSummary(bins: BookingEmailInput["bins"]) {
  return (
    [
      bins.general && `${bins.general} general`,
      bins.recycling && `${bins.recycling} recycling`,
      bins.garden && `${bins.garden} garden`,
    ]
      .filter(Boolean)
      .join(", ") || "—"
  );
}

function escape(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function sendBookingEmails(input: BookingEmailInput) {
  if (notConfigured() || !resend || !fromAddress) return;

  const rows: Array<[string, string]> = [
    ["Reference", input.ref],
    ["Postcode", escape(input.postcode || "—")],
    ["Bins", escape(binSummary(input.bins))],
    ["Plan", `${escape(input.planName)} (${escape(input.planCadence)})`],
    ["Total per clean", `£${input.totalPerClean}`],
  ];

  // Customer confirmation
  const customerBody = `
    <p style="margin:0 0 12px 0;font-size:18px;font-weight:600;">Thanks${
      input.firstName ? `, ${escape(input.firstName)}` : ""
    }.</p>
    <p style="margin:0 0 12px 0;">We&rsquo;ve got your booking request. We&rsquo;ll match your address to a council collection day and email again to confirm — usually within a few hours.</p>
    <p style="margin:0;">Quote ref <strong>${input.ref}</strong> if you need to call us in the meantime.</p>
    ${summaryRows(rows)}
    <p style="margin:18px 0 0 0;font-size:13px;color:#5a6660;">No card needed today. We&rsquo;ll set up payment after the first confirmed clean.</p>
  `;

  // Internal notification
  const internalRows: Array<[string, string]> = [
    ["Reference", input.ref],
    ["Name", escape(`${input.firstName} ${input.lastName}`.trim() || "—")],
    ["Email", `<a href="mailto:${escape(input.email)}" style="color:${FOREST};">${escape(input.email)}</a>`],
    ["Phone", `<a href="tel:${escape(input.phone)}" style="color:${FOREST};">${escape(input.phone)}</a>`],
    ["Address", escape(input.address || "—").replace(/\n/g, "<br>")],
    ["Postcode", escape(input.postcode || "—")],
    ["Bins", escape(binSummary(input.bins))],
    ["Plan", `${escape(input.planName)} (${escape(input.planCadence)})`],
    ["Total per clean", `£${input.totalPerClean}`],
  ];

  const internalBody = `
    <p style="margin:0 0 12px 0;font-size:18px;font-weight:600;">New booking request</p>
    <p style="margin:0;">Replying to this email will reach the customer directly.</p>
    ${summaryRows(internalRows)}
    ${
      input.notes
        ? `<p style="margin:18px 0 6px 0;font-size:13px;font-weight:600;color:#5a6660;text-transform:uppercase;letter-spacing:.05em;">Access notes</p>
           <p style="margin:0;padding:12px 14px;background:${CREAM};border:1px solid ${RULE};white-space:pre-wrap;">${escape(input.notes)}</p>`
        : ""
    }
  `;

  const sends = await Promise.allSettled([
    input.email
      ? resend.emails.send({
          from: fromAddress,
          to: input.email,
          subject: `Your booking is pending · ${input.ref}`,
          html: shell("Booking pending", customerBody),
        })
      : Promise.resolve(null),
    resend.emails.send({
      from: fromAddress,
      to: notifyAddress,
      replyTo: input.email || undefined,
      subject: `New booking · ${input.ref} · ${input.postcode}`,
      html: shell("New booking request", internalBody),
    }),
  ]);

  for (const result of sends) {
    if (result.status === "rejected") {
      console.error("[email] send failed", result.reason);
    }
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

export async function sendCommercialEnquiry(input: CommercialEnquiryInput) {
  if (notConfigured() || !resend || !fromAddress) return;

  const internalRows: Array<[string, string]> = [
    ["Reference", input.ref],
    ["Business", escape(input.businessName || "—")],
    ["Contact", escape(input.contactName || "—")],
    ["Email", `<a href="mailto:${escape(input.email)}" style="color:${FOREST};">${escape(input.email)}</a>`],
    ["Phone", `<a href="tel:${escape(input.phone)}" style="color:${FOREST};">${escape(input.phone)}</a>`],
    ["Site address", escape(input.address || "—").replace(/\n/g, "<br>")],
    ["Bins / sizes", escape(input.binSummary || "—")],
    ["Frequency", escape(input.frequency || "—")],
  ];

  const internalBody = `
    <p style="margin:0 0 12px 0;font-size:18px;font-weight:600;">New commercial enquiry</p>
    <p style="margin:0;">Replying to this email will reach the contact directly.</p>
    ${summaryRows(internalRows)}
    ${
      input.notes
        ? `<p style="margin:18px 0 6px 0;font-size:13px;font-weight:600;color:#5a6660;text-transform:uppercase;letter-spacing:.05em;">Notes</p>
           <p style="margin:0;padding:12px 14px;background:${CREAM};border:1px solid ${RULE};white-space:pre-wrap;">${escape(input.notes)}</p>`
        : ""
    }
  `;

  const customerBody = `
    <p style="margin:0 0 12px 0;font-size:18px;font-weight:600;">Thanks${input.contactName ? `, ${escape(input.contactName)}` : ""}.</p>
    <p style="margin:0 0 12px 0;">We&rsquo;ve got your enquiry for ${escape(input.businessName || "your business")}. We&rsquo;ll review what you&rsquo;ve sent and come back within one business day with a quote or a question.</p>
    <p style="margin:0;">Your reference is <strong>${input.ref}</strong>.</p>
    ${summaryRows(internalRows.filter(([k]) => k !== "Email" && k !== "Phone"))}
  `;

  const sends = await Promise.allSettled([
    input.email
      ? resend.emails.send({
          from: fromAddress,
          to: input.email,
          subject: `Your enquiry · ${input.ref}`,
          html: shell("Enquiry received", customerBody),
        })
      : Promise.resolve(null),
    resend.emails.send({
      from: fromAddress,
      to: notifyAddress,
      replyTo: input.email || undefined,
      subject: `Commercial enquiry · ${input.ref} · ${input.businessName || "no business name"}`,
      html: shell("New commercial enquiry", internalBody),
    }),
  ]);

  for (const result of sends) {
    if (result.status === "rejected") {
      console.error("[email] commercial send failed", result.reason);
    }
  }
}

export async function sendWaitlistEmail(email: string, postcode: string) {
  if (notConfigured() || !resend || !fromAddress) return;
  if (!email) return;

  const body = `
    <p style="margin:0 0 12px 0;font-size:18px;font-weight:600;">New waitlist signup</p>
    ${summaryRows([
      ["Email", `<a href="mailto:${escape(email)}" style="color:${FOREST};">${escape(email)}</a>`],
      ["Postcode", escape(postcode || "—")],
    ])}
    <p style="margin:18px 0 0 0;font-size:13px;color:#5a6660;">Reply to this email to reach the signup directly.</p>
  `;

  const result = await resend.emails.send({
    from: fromAddress,
    to: notifyAddress,
    replyTo: email,
    subject: `Waitlist · ${postcode || "no postcode"}`,
    html: shell("Waitlist signup", body),
  });

  if (result.error) console.error("[email] waitlist send failed", result.error);
}
