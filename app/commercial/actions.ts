"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { track } from "@vercel/analytics/server";
import { sendCommercialEnquiry } from "@/lib/email";
import { makeRef, submitEnquiry as sendEnquiryToPackedDay } from "@/lib/packed-day";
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

  // Packed Day has no commercial kind on an enquiry, so the business and the
  // site's details ride along as fields on the lead's timeline.
  const ref = makeRef("COM");
  const sent = await sendEnquiryToPackedDay({
    name: enquiry.contactName,
    email: enquiry.email,
    phone: enquiry.phone,
    subject: `Commercial enquiry · ${enquiry.businessName}`,
    message: enquiry.notes || `Commercial enquiry from ${enquiry.businessName}.`,
    fields: {
      Reference: ref,
      Business: enquiry.businessName,
      "Site address": enquiry.address,
      Bins: enquiry.binSummary,
      Frequency: enquiry.frequency,
    },
  });

  try {
    await sendCommercialEnquiry({ ...enquiry, ref }, !sent.ok);
  } catch (err) {
    console.error("[commercial] email send failed", err);
    if (!sent.ok) return { error: "send-failed" };
  }

  await track("Commercial Enquiry Sent", { frequency: enquiry.frequency });
  redirect(
    `/commercial/sent?${new URLSearchParams({ ref, contactName: enquiry.contactName }).toString()}`,
  );
}
