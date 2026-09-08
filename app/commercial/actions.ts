"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { recordCommercialEnquiry } from "@/lib/crm";
import { sendCommercialEnquiry } from "@/lib/email";
import { sendAdminPush } from "@/lib/push";
import { parseForm, trimmed, optionalText, type FormState } from "@/lib/form-state";

const schema = z.object({
  businessName: trimmed.min(1, "Please tell us your business name."),
  contactName: trimmed.min(1, "Please tell us your name."),
  email: trimmed.pipe(z.email("That doesn't look like an email address.")),
  phone: trimmed.min(1, "Please give us a phone number."),
  address: trimmed.min(1, "Please give us the site address."),
  binSummary: trimmed.min(1, "Please tell us what bins you have."),
  frequency: trimmed.min(1, "Please pick a frequency."),
  notes: optionalText(""),
});

export async function submitEnquiry(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(schema, formData);
  if (!parsed.ok) return parsed.state;
  const enquiry = parsed.data;

  let ref: string;
  try {
    const recorded = await recordCommercialEnquiry(enquiry);
    ref = recorded.ref;

    try {
      await sendCommercialEnquiry({ ...enquiry, ref, customerId: recorded.id });
    } catch (err) {
      console.error("[commercial] email send failed", err);
    }

    await sendAdminPush({
      title: "Commercial enquiry",
      body: enquiry.businessName || enquiry.contactName || enquiry.email,
      url: recorded.id ? `/admin/customers/${recorded.id}` : "/admin",
    });
  } catch (err) {
    console.error("[commercial] submit failed", err);
    return { error: "send-failed" };
  }

  redirect(
    `/commercial/sent?${new URLSearchParams({ ref, contactName: enquiry.contactName }).toString()}`,
  );
}
