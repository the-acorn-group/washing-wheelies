import { defineAction } from "astro:actions";
import { z } from "astro:schema";
import { recordCommercialEnquiry, recordContactMessage } from "@/lib/crm";
import { sendCommercialEnquiry, sendContactMessage } from "@/lib/email";
import { sendAdminPush } from "@/lib/push";

// Replaces the inline `"use server"` functions the Next pages declared. Each
// action still does the same three things — persist to the CRM, send the
// emails, notify the admin devices — and the page that owns the form does the
// redirect from the result, which keeps the PRG behaviour intact.
//
// A failed email must never lose the enquiry, so sends stay wrapped in
// try/catch exactly as before.

const trimmed = z.string().trim();

export const server = {
  contact: defineAction({
    accept: "form",
    input: z.object({
      name: trimmed.min(1, "Please tell us your name."),
      email: trimmed.email("That doesn't look like an email address."),
      phone: trimmed.optional().default(""),
      subject: trimmed.min(1, "Please pick a subject."),
      message: trimmed.min(1, "Please write a message."),
    }),
    handler: async (input) => {
      const { id: customerId, ref } = await recordContactMessage(input);

      try {
        await sendContactMessage({ ...input, ref, customerId });
      } catch (err) {
        console.error("[contact] email send failed", err);
      }

      await sendAdminPush({
        title: "New message",
        body: `${input.name || input.email} · ${input.subject || "General"}`,
        url: customerId ? `/admin/customers/${customerId}` : "/admin",
      });

      return { ref, name: input.name };
    },
  }),

  commercialEnquiry: defineAction({
    accept: "form",
    input: z.object({
      businessName: trimmed.min(1, "Please tell us your business name."),
      contactName: trimmed.min(1, "Please tell us your name."),
      email: trimmed.email("That doesn't look like an email address."),
      phone: trimmed.min(1, "Please give us a phone number."),
      address: trimmed.min(1, "Please give us the site address."),
      binSummary: trimmed.min(1, "Please tell us what bins you have."),
      frequency: trimmed.min(1, "Please pick a frequency."),
      notes: trimmed.optional().default(""),
    }),
    handler: async (input) => {
      const { id: customerId, ref } = await recordCommercialEnquiry(input);

      try {
        await sendCommercialEnquiry({ ...input, ref, customerId });
      } catch (err) {
        console.error("[commercial] email send failed", err);
      }

      await sendAdminPush({
        title: "Commercial enquiry",
        body: input.businessName || input.contactName || input.email,
        url: customerId ? `/admin/customers/${customerId}` : "/admin",
      });

      return { ref, contactName: input.contactName };
    },
  }),
};
