import { ActionError, defineAction } from "astro:actions";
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
import { clampInt } from "@/lib/booking-state";
import {
  createDraft,
  isStaleDraft,
  readDraft,
  resumeUrl,
  writeDraft,
} from "@/lib/booking-session";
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

  // --- Booking steps --------------------------------------------------------
  // Each step writes what it collected into the visitor's draft and the page
  // then redirects to the next clean URL. Nothing is threaded through the
  // query string, so /book/bins and /book/when carry no state of their own.

  /** Step 1 → 2: the visitor picked a plan for a covered postcode. */
  startBooking: defineAction({
    accept: "form",
    input: z.object({
      postcode: optionalText(""),
      plan: optionalText("monthly"),
    }),
    handler: async (input, context) => {
      const plan = input.plan === "one-off" ? "one-off" : "monthly";

      // A new draft on a new token, so a form still open on the previous
      // booking is recognisably stale rather than silently merging into this
      // one.
      const draft = await createDraft(context, { postcode: input.postcode, plan });
      return { started: Boolean(draft) };
    },
  }),

  saveBins: defineAction({
    accept: "form",
    input: z.object({
      draftToken: optionalText(""),
      general: optionalText("0"),
      recycling: optionalText("0"),
      garden: optionalText("0"),
      food: optionalText("0"),
    }),
    handler: async (input, context) => {
      // Another tab (or an adopted resume link) took over this browser's draft
      // after this form was rendered. Refuse rather than merging two bookings.
      if (isStaleDraft(context, input.draftToken)) return { kind: "stale" as const };

      const bins = {
        general: clampInt(input.general),
        recycling: clampInt(input.recycling),
        garden: clampInt(input.garden),
        food: clampInt(input.food),
      };
      await writeDraft(context, bins);
      return { kind: "saved" as const };
    },
  }),

  saveWhen: defineAction({
    accept: "form",
    input: z.object({
      draftToken: optionalText(""),
      when: optionalText(""),
      binDay: optionalText(""),
      cleanDate: optionalText(""),
    }),
    handler: async (input, context) => {
      // Another tab (or an adopted resume link) took over this browser's draft
      // after this form was rendered. Refuse rather than merging two bookings.
      if (isStaleDraft(context, input.draftToken)) return { kind: "stale" as const };

      await writeDraft(context, {
        when: input.when,
        binDay: input.binDay,
        cleanDate: input.cleanDate,
      });
      return { kind: "saved" as const };
    },
  }),

  /** Address chosen from the council lookup on step 3. */
  chooseAddress: defineAction({
    accept: "form",
    input: z.object({
      draftToken: optionalText(""),
      addrId: optionalText(""),
      addr: optionalText(""),
      /** "1" when the visitor rejected the council's answer. */
      override: optionalText(""),
    }),
    handler: async (input, context) => {
      // Another tab (or an adopted resume link) took over this browser's draft
      // after this form was rendered. Refuse rather than merging two bookings.
      if (isStaleDraft(context, input.draftToken)) return { kind: "stale" as const };

      await writeDraft(context, {
        addrId: input.addrId,
        addr: input.addr,
        override: input.override === "1",
      });
      return { kind: "saved" as const };
    },
  }),

  // Optional "email me my quote" from step 3: email the price plus a link to
  // pick up where they left off, and capture the visitor as a lead (which also
  // arms the abandoned-booking reminder). The link carries the draft token, so
  // opening it on another device adopts the same booking.
  emailQuote: defineAction({
    accept: "form",
    input: z.object({
      draftToken: optionalText(""),
      email: trimmed.pipe(z.email("That doesn't look like an email address.")),
    }),
    handler: async (input, context) => {
      // Another tab (or an adopted resume link) took over this browser's draft
      // after this form was rendered. Refuse rather than merging two bookings.
      if (isStaleDraft(context, input.draftToken)) return { kind: "stale" as const };

      const email = input.email;
      const draft = await writeDraft(context, {}, email);
      if (!draft) {
        throw new ActionError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Couldn't save your quote just now — please try again.",
        });
      }

      const { plan, postcode } = draft.state;
      const bins = {
        general: draft.state.general,
        recycling: draft.state.recycling,
        garden: draft.state.garden,
        food: draft.state.food,
      };
      const totalPerClean = priceForBins(plan, chargeableBins(plan, bins));
      const url = resumeUrl(draft.token);

      await recordResumeRequest({ email, postcode, draftUrl: url });

      try {
        await sendQuoteEmail({ to: email, url, postcode, plan, bins, totalPerClean });
      } catch (err) {
        console.error("[booking] quote email send failed", err);
      }

      return { kind: "sent" as const };
    },
  }),

  submitBooking: defineAction({
    accept: "form",
    input: z.object({
      draftToken: optionalText(""),
      firstName: trimmed.min(1, "Please tell us your first name."),
      lastName: trimmed.min(1, "Please tell us your last name."),
      email: trimmed.pipe(z.email("That doesn't look like an email address.")),
      phone: trimmed.min(1, "Please give us a mobile number."),
      address: trimmed.min(1, "Please give us your address."),
      notes: optionalText(""),
    }),
    handler: async (input, context) => {
      // Another tab (or an adopted resume link) took over this browser's draft
      // after this form was rendered. Refuse rather than merging two bookings.
      if (isStaleDraft(context, input.draftToken)) return { kind: "stale" as const };

      // The booking itself comes from the draft, not the form — the form only
      // collects the customer's details.
      const draft = await readDraft(context);
      if (!draft) return { kind: "no-draft" as const };

      const { postcode } = draft.state;

      // Re-derive plan availability server-side so a tampered draft can't book
      // the regular round outside its area.
      let plan: CustomerPlan = draft.state.plan;
      if (plan === "monthly") {
        const coverage = await checkCoverage(postcode);
        if (!coverage || coverage.kind !== "covered" || !coverage.monthly) {
          plan = "one-off";
        }
      }

      const bins = {
        general: draft.state.general,
        recycling: draft.state.recycling,
        garden: draft.state.garden,
        food: draft.state.food,
      };

      // The regular round starts at two bins (the free caddy doesn't count).
      if (plan === "monthly" && chargeableBins(plan, bins) < site.pricing.monthly.minBins) {
        return { kind: "under-minimum" as const };
      }

      const totalPerClean = priceForBins(plan, chargeableBins(plan, bins));
      const collectionDay = resolveCollectionDay(
        plan,
        draft.state.when,
        draft.state.binDay,
        draft.state.cleanDate,
      );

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

      // Park a receipt on the draft so /book/done can render without params.
      // The draft is cleared when they start a new booking, or by the cron.
      await writeDraft(context, {
        completed: { ref, firstName: input.firstName, collectionDay, totalPerClean },
      });

      return { kind: "booked" as const };
    },
  }),
};
