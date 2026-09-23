"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { track } from "@vercel/analytics/server";
import { sendContactMessage } from "@/lib/email";
import { makeRef, submitEnquiry } from "@/lib/packed-day";
import { parseForm, trimmed, optionalText, type FormState } from "@/lib/form-state";

const schema = z.object({
  name: trimmed.min(1, "Please tell us your name."),
  email: trimmed.pipe(z.email("That doesn't look like an email address.")),
  phone: optionalText(""),
  subject: trimmed.min(1, "Please pick a subject."),
  message: trimmed.min(1, "Please write a message."),
});

// Send it to Packed Day, acknowledge it to the customer, then redirect to the
// confirmation page (POST/Redirect/GET, so a refresh can't resubmit). Packed
// Day alerts us when it takes the message; when it doesn't, the email to us is
// how it still arrives. A failed email must never lose the enquiry, so the
// send stays in a try/catch.
export async function submitContact(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(schema, formData);
  if (!parsed.ok) return parsed.state;
  const input = parsed.data;

  const ref = makeRef("MSG");
  const sent = await submitEnquiry({ ...input, fields: { Reference: ref } });

  try {
    await sendContactMessage({ ...input, ref }, !sent.ok);
  } catch (err) {
    console.error("[contact] email send failed", err);
    // Neither Packed Day nor our inbox has it: say so rather than thank them.
    if (!sent.ok) return { error: "send-failed" };
  }

  await track("Contact Sent", { subject: input.subject });
  redirect(`/contact/sent?${new URLSearchParams({ ref, name: input.name }).toString()}`);
}
