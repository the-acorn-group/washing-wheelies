"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { track } from "@vercel/analytics/server";
import { sendWaitlistEmail } from "@/lib/email";
import { submitEnquiry } from "@/lib/packed-day";
import { parseForm, trimmed, optionalText, type FormState } from "@/lib/form-state";

// The booking itself is Packed Day's form (see /book); what is left here is
// the waitlist for a postcode we don't cover, on /book/waitlist, which the
// form links to when it turns someone away. A signup goes to Packed
// Day as an enquiry, and when Packed Day doesn't take it the owner is emailed
// instead, so nothing submitted is ever only in a log.

const waitlistSchema = z.object({
  email: trimmed.pipe(z.email("That doesn't look like an email address.")),
  postcode: optionalText(""),
});

export async function joinWaitlist(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(waitlistSchema, formData);
  if (!parsed.ok) return parsed.state;
  const { email, postcode } = parsed.data;

  // Packed Day has no waitlist of its own, so a signup is an enquiry: a lead
  // with the postcode on their timeline, answered from the Inbox when we
  // reach them.
  const sent = await submitEnquiry({
    name: email,
    email,
    subject: `Waitlist · ${postcode || "no postcode"}`,
    message: `Asked to hear when we cover ${postcode || "their postcode"}.`,
    fields: { Postcode: postcode, Source: "Waitlist" },
  });

  if (!sent.ok) {
    try {
      await sendWaitlistEmail(email, postcode);
    } catch (err) {
      console.error("[waitlist] email send failed", err);
    }
  }

  await track("Waitlist Joined");
  redirect(`/book/waitlist?${new URLSearchParams({ postcode, email }).toString()}`);
}
