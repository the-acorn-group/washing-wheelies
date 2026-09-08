"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import {
  recordBooking,
  recordResumeRequest,
  recordWaitlistSignup,
} from "@/lib/crm";
import { sendBookingEmails, sendQuoteEmail, sendWaitlistEmail } from "@/lib/email";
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
import { parseForm, trimmed, optionalText, type FormState } from "@/lib/form-state";

// Each step writes what it collected into the visitor's draft and then
// redirects to the next clean URL. Nothing is threaded through the query
// string, so /book/bins and /book/when carry no state of their own.
//
// A failed email must never lose the booking, so sends stay wrapped in
// try/catch and the CRM write happens first.

/** Where a submit lands when another tab has taken over this browser's draft. */
const CONFLICT = "/book?conflict=1";

const draftTokenField = { draftToken: optionalText("") };

/** Step 1 → 2: the visitor picked a plan for a covered postcode. */
export async function startBooking(formData: FormData): Promise<void> {
  const postcode = String(formData.get("postcode") ?? "").trim();
  const plan = formData.get("plan") === "one-off" ? "one-off" : "monthly";

  // A new draft on a new token, so a form still open on the previous booking
  // is recognisably stale rather than silently merging into this one.
  const draft = await createDraft({ postcode, plan });

  // `started` tells step 2 a draft really was created, so it can tell the
  // difference between "no booking yet" and "the browser dropped our cookie".
  redirect(draft ? "/book/bins?started=1" : "/book/bins");
}

const waitlistSchema = z.object({
  email: trimmed.pipe(z.email("That doesn't look like an email address.")),
  postcode: optionalText(""),
});

export async function joinWaitlist(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(waitlistSchema, formData);
  if (!parsed.ok) return parsed.state;
  const { email, postcode } = parsed.data;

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

  redirect(`/book/waitlist?${new URLSearchParams({ postcode, email }).toString()}`);
}

const binsSchema = z.object({
  ...draftTokenField,
  general: optionalText("0"),
  recycling: optionalText("0"),
  garden: optionalText("0"),
  food: optionalText("0"),
});

export async function saveBins(formData: FormData): Promise<void> {
  const input = binsSchema.parse(Object.fromEntries(formData));

  // Another tab (or an adopted resume link) took over this browser's draft
  // after this form was rendered. Refuse rather than merging two bookings.
  if (await isStaleDraft(input.draftToken)) redirect(CONFLICT);

  await writeDraft({
    general: clampInt(input.general),
    recycling: clampInt(input.recycling),
    garden: clampInt(input.garden),
    food: clampInt(input.food),
  });
  redirect("/book/when");
}

const whenSchema = z.object({
  ...draftTokenField,
  when: optionalText(""),
  binDay: optionalText(""),
  cleanDate: optionalText(""),
});

export async function saveWhen(formData: FormData): Promise<void> {
  const input = whenSchema.parse(Object.fromEntries(formData));

  if (await isStaleDraft(input.draftToken)) redirect(CONFLICT);

  const draft = await writeDraft({
    when: input.when,
    binDay: input.binDay,
    cleanDate: input.cleanDate,
  });

  // Choosing only the mode (bin-day vs date) re-renders this step; choosing an
  // actual day moves on.
  const picked = draft?.state;
  redirect(picked?.binDay || picked?.cleanDate ? "/book/details" : "/book/when");
}

const addressSchema = z.object({
  ...draftTokenField,
  addrId: optionalText(""),
  addr: optionalText(""),
  /** "1" when the visitor rejected the council's answer. */
  override: optionalText(""),
});

/** Address chosen from the council lookup on step 3. */
export async function chooseAddress(formData: FormData): Promise<void> {
  const input = addressSchema.parse(Object.fromEntries(formData));

  if (await isStaleDraft(input.draftToken)) redirect(CONFLICT);

  await writeDraft({
    addrId: input.addrId,
    addr: input.addr,
    override: input.override === "1",
  });
  redirect("/book/when");
}

const quoteSchema = z.object({
  ...draftTokenField,
  email: trimmed.pipe(z.email("That doesn't look like an email address.")),
});

// Optional "email me my quote" from step 3: email the price plus a link to
// pick up where they left off, and capture the visitor as a lead (which also
// arms the abandoned-booking reminder). The link carries the draft token, so
// opening it on another device adopts the same booking.
export async function emailQuote(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(quoteSchema, formData);
  if (!parsed.ok) return parsed.state;
  const { draftToken, email } = parsed.data;

  if (await isStaleDraft(draftToken)) redirect(CONFLICT);

  const draft = await writeDraft({}, email);
  if (!draft) return { error: "Couldn't save your quote just now, please try again." };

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

  redirect("/book/when?quoteSent=1");
}

const bookingSchema = z.object({
  ...draftTokenField,
  firstName: trimmed.min(1, "Please tell us your first name."),
  lastName: trimmed.min(1, "Please tell us your last name."),
  email: trimmed.pipe(z.email("That doesn't look like an email address.")),
  phone: trimmed.min(1, "Please give us a mobile number."),
  address: trimmed.min(1, "Please give us your address."),
  notes: optionalText(""),
});

export async function submitBooking(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(bookingSchema, formData);
  if (!parsed.ok) return parsed.state;
  const input = parsed.data;

  if (await isStaleDraft(input.draftToken)) redirect(CONFLICT);

  // The booking itself comes from the draft, not the form; the form only
  // collects the customer's details.
  const draft = await readDraft();
  if (!draft) redirect("/book");

  const { postcode } = draft.state;

  // Re-derive plan availability server-side so a tampered draft can't book the
  // regular round outside its area.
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
    redirect("/book/bins?min=1");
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

  // Park a receipt on the draft so /book/done can render without params. The
  // draft is cleared when they start a new booking, or by the cron.
  await writeDraft({
    completed: { ref, firstName: input.firstName, collectionDay, totalPerClean },
  });

  redirect("/book/done");
}
