"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { recordContactMessage } from "@/lib/crm";
import { sendContactMessage } from "@/lib/email";
import { sendAdminPush } from "@/lib/push";
import { parseForm, trimmed, optionalText, type FormState } from "@/lib/form-state";

const schema = z.object({
  name: trimmed.min(1, "Please tell us your name."),
  email: trimmed.pipe(z.email("That doesn't look like an email address.")),
  phone: optionalText(""),
  subject: trimmed.min(1, "Please pick a subject."),
  message: trimmed.min(1, "Please write a message."),
});

// Persist to the CRM, send the emails, notify the admin devices, then redirect
// to the confirmation page (POST/Redirect/GET, so a refresh can't resubmit).
// A failed email must never lose the enquiry, so the send stays in a try/catch.
export async function submitContact(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(schema, formData);
  if (!parsed.ok) return parsed.state;
  const input = parsed.data;

  let ref: string;
  try {
    const recorded = await recordContactMessage(input);
    ref = recorded.ref;

    try {
      await sendContactMessage({ ...input, ref, customerId: recorded.id });
    } catch (err) {
      console.error("[contact] email send failed", err);
    }

    await sendAdminPush({
      title: "New message",
      body: `${input.name || input.email} · ${input.subject || "General"}`,
      url: recorded.id ? `/admin/customers/${recorded.id}` : "/admin",
    });
  } catch (err) {
    console.error("[contact] submit failed", err);
    return { error: "send-failed" };
  }

  redirect(`/contact/sent?${new URLSearchParams({ ref, name: input.name }).toString()}`);
}
