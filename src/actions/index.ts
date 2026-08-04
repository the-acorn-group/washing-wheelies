import { defineAction } from "astro:actions";
import { z } from "astro/zod";
import {
  recordBooking,
  recordCommercialEnquiry,
  recordContactMessage,
  recordResumeRequest,
  recordWaitlistSignup,
} from "@/lib/crm";
import {
  sendBookingEmails,
  sendCommercialEnquiry,
  sendContactMessage,
  sendQuoteEmail,
  sendWaitlistEmail,
} from "@/lib/email";
import { sendAdminPush } from "@/lib/push";
import { chargeableBins, priceForBins, site } from "@/lib/site";
import { clampInt, stateQuery } from "@/lib/booking-state";
import { resolveCollectionDay } from "@/lib/booking-day";
import { checkCoverage } from "@/lib/postcode";
import { PLAN_LABELS, type CustomerPlan } from "@/lib/crm-types";
import { admin } from "./admin";

// Replaces the inline `"use server"` functions the Next pages declared. Each
// action still does the same three things — persist to the CRM, send the
// emails, notify the admin devices — and the page that owns the form does the
// redirect from the result, which keeps the PRG behaviour intact.
//
// A failed email must never lose the enquiry, so sends stay wrapped in
// try/catch exactly as before.

const trimmed = z.string().trim();

/**
 * An optional text field from a form.
 *
 * Astro hands empty form fields to the schema as `null`, and `z.string()`
 * rejects null — `.optional()` only forgives `undefined`. Using
 * `trimmed.optional().default(...)` therefore fails validation the moment
 * someone leaves an optional box blank (an empty Access notes textarea was
 * enough to make the whole booking bounce). Accept null and undefined alike,
 * and fold both onto the fallback.
 */
const optionalText = (fallback = "") =>
  trimmed.nullish().transform((value) => value ?? fallback);

export const server = {
  // Admin mutations live in ./admin and are called as actions.admin.*
  admin,

  contact: defineAction({
    accept: "form",
    input: z.object({
      name: trimmed.min(1, "Please tell us your name."),
      email: trimmed.pipe(z.email("That doesn't look like an email address.")),
      phone: optionalText(""),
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
      email: trimmed.pipe(z.email("That doesn't look like an email address.")),
      phone: trimmed.min(1, "Please give us a phone number."),
      address: trimmed.min(1, "Please give us the site address."),
      binSummary: trimmed.min(1, "Please tell us what bins you have."),
      frequency: trimmed.min(1, "Please pick a frequency."),
      notes: optionalText(""),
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

  joinWaitlist: defineAction({
    accept: "form",
    input: z.object({
      email: trimmed.pipe(z.email("That doesn't look like an email address.")),
      postcode: optionalText(""),
    }),
    handler: async ({ email, postcode }) => {
      const customerId = await recordWaitlistSignup(email, postcode);

      try {
        await sendWaitlistEmail(email, postcode, customerId);
      } catch (err) {
        console.error("[waitlist] email send failed", err);
      }

      await sendAdminPush({
        title: "Waitlist signup",
        body: `${email} · ${postcode || "no postcode"}`,
        url: customerId ? `/admin/customers/${customerId}` : "/admin",
      });

      return { email, postcode };
    },
  }),

  // Optional "email me my quote" from step 3: email the price plus a link to
  // pick up where they left off, and capture the visitor as a lead (which also
  // arms the abandoned-booking reminder). `state` carries the step's query.
  emailQuote: defineAction({
    accept: "form",
    input: z.object({
      email: trimmed.pipe(z.email("That doesn't look like an email address.")),
      postcode: optionalText(""),
      plan: optionalText("monthly"),
      general: optionalText("0"),
      recycling: optionalText("0"),
      garden: optionalText("0"),
      food: optionalText("0"),
      state: optionalText(""),
    }),
    handler: async (input) => {
      const plan = input.plan === "one-off" ? "one-off" : "monthly";
      const bins = {
        general: clampInt(input.general),
        recycling: clampInt(input.recycling),
        garden: clampInt(input.garden),
        food: clampInt(input.food),
      };
      const totalPerClean = priceForBins(plan, chargeableBins(plan, bins));
      const url = `${site.url}/book/when${input.state ? `?${input.state}` : ""}`;

      await recordResumeRequest({ email: input.email, postcode: input.postcode, draftUrl: url });

      try {
        await sendQuoteEmail({
          to: input.email,
          url,
          postcode: input.postcode,
          plan,
          bins,
          totalPerClean,
        });
      } catch (err) {
        console.error("[booking] quote email send failed", err);
      }

      return { state: input.state };
    },
  }),

  submitBooking: defineAction({
    accept: "form",
    input: z.object({
      postcode: optionalText(""),
      plan: optionalText("monthly"),
      general: optionalText("0"),
      recycling: optionalText("0"),
      garden: optionalText("0"),
      food: optionalText("0"),
      when: optionalText(""),
      binDay: optionalText(""),
      cleanDate: optionalText(""),
      firstName: trimmed.min(1, "Please tell us your first name."),
      lastName: trimmed.min(1, "Please tell us your last name."),
      email: trimmed.pipe(z.email("That doesn't look like an email address.")),
      phone: trimmed.min(1, "Please give us a mobile number."),
      address: trimmed.min(1, "Please give us your address."),
      notes: optionalText(""),
    }),
    handler: async (input) => {
      const { postcode } = input;

      // Re-derive plan availability server-side so a tampered form can't book
      // the regular round outside its area.
      let plan: CustomerPlan = input.plan === "one-off" ? "one-off" : "monthly";
      if (plan === "monthly") {
        const coverage = await checkCoverage(postcode);
        if (!coverage || coverage.kind !== "covered" || !coverage.monthly) {
          plan = "one-off";
        }
      }

      const bins = {
        general: clampInt(input.general),
        recycling: clampInt(input.recycling),
        garden: clampInt(input.garden),
        food: clampInt(input.food),
      };

      // The regular round starts at two bins (the free caddy doesn't count).
      // The action can't redirect, so hand the page a query to bounce to.
      if (plan === "monthly" && chargeableBins(plan, bins) < site.pricing.monthly.minBins) {
        return {
          kind: "under-minimum" as const,
          query: stateQuery({ postcode, plan, ...bins }, { min: "1" }),
        };
      }

      const totalPerClean = priceForBins(plan, chargeableBins(plan, bins));
      const collectionDay = resolveCollectionDay(plan, input.when, input.binDay, input.cleanDate);

      const booking = {
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email,
        phone: input.phone,
        address: input.address,
        notes: input.notes,
        postcode,
        plan,
        bins,
        totalPerClean,
        collectionDay,
      };

      const { id: customerId, ref } = await recordBooking(booking);

      try {
        await sendBookingEmails({ ...booking, ref, customerId });
      } catch (err) {
        console.error("[booking] email send failed", err);
      }

      await sendAdminPush({
        title: `New booking · £${totalPerClean}/clean`,
        body: [`${input.firstName} ${input.lastName}`, postcode, PLAN_LABELS[plan], collectionDay]
          .filter(Boolean)
          .join(" · "),
        url: customerId ? `/admin/customers/${customerId}` : "/admin",
      });

      return {
        kind: "booked" as const,
        ref,
        postcode,
        plan,
        bins,
        firstName: input.firstName,
        collectionDay,
      };
    },
  }),
};
