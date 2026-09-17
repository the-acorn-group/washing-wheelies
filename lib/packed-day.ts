import "server-only";

// Packed Day is the CRM: customers, the round, the inbox. Every form on the
// site ends up there through its public API, keyed by PACKED_DAY_API_KEY, and
// this is the only file that talks to it.
//
// A key only ever submits (it cannot read a customer back), so nothing here
// can leak data, and Packed Day only fills blanks on a customer it already
// has. Every call resolves to a result rather than throwing: a form treats
// "not accepted" as the cue to email the owner itself (see the actions), so a
// Packed Day outage costs a notification path, never a booking. Without the
// key every call is a logged miss, which lands on that same email path.

// www, not the bare domain: that redirects, and fetch drops the Authorization
// header when a redirect changes host, so every call would arrive keyless.
const apiUrl = (process.env.PACKED_DAY_API_URL || "https://www.packed.day/api/v1").replace(/\/+$/, "");
const apiKey = process.env.PACKED_DAY_API_KEY;

/** Long enough for a cold function, short enough that a form never hangs. */
const TIMEOUT_MS = 8000;

export type PackedDayResult = { ok: true } | { ok: false; error: string };

async function post(path: string, body: Record<string, unknown>): Promise<PackedDayResult> {
  if (!apiKey) {
    console.warn(`[packed-day] PACKED_DAY_API_KEY not set, not sending ${path}`);
    return { ok: false, error: "not-configured" };
  }

  try {
    const response = await fetch(`${apiUrl}/${path}`, {
      method: "POST",
      headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    const json = (await response.json().catch(() => null)) as
      | { ok?: boolean; error?: string; message?: string; fields?: Record<string, string> }
      | null;
    if (response.ok && json?.ok) return { ok: true };

    const error = json?.error ?? `http-${response.status}`;
    console.error(`[packed-day] ${path} refused`, response.status, error, json?.message, json?.fields ?? "");
    return { ok: false, error };
  } catch (err) {
    console.error(`[packed-day] ${path} failed`, err);
    return { ok: false, error: "unreachable" };
  }
}

export function makeRef(prefix: "WW" | "COM" | "MSG"): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

/**
 * A booking, as a visit planned for the day (no time: the round is worked by
 * the day). `day` is "YYYY-MM-DD" and has to fall inside Packed Day's booking
 * window, tomorrow to sixty days out; see bookingDayFor in lib/booking-day.ts.
 */
export function submitBooking(input: {
  ref: string;
  day: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  postcode: string;
  /** The bins, as the customer's service line. */
  service: string;
  plan: "monthly" | "one-off";
  totalPerClean: number;
  notes: string;
}): Promise<PackedDayResult> {
  return post("bookings", {
    day: input.day,
    name: input.name,
    email: input.email,
    phone: input.phone,
    address: input.address,
    postcode: input.postcode,
    service: input.service,
    plan: input.plan === "monthly" ? "recurring" : "one-off",
    value: input.totalPerClean,
    notes: [input.notes, `Ref ${input.ref}`].filter(Boolean).join("\n\n"),
  });
}

/**
 * An enquiry: the person becomes a lead (or an existing customer has blanks
 * filled) with the message unread in the Inbox. `fields` land on their
 * timeline as sent, which is where the site's own details go.
 */
export function submitEnquiry(input: {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  fields: Record<string, string>;
}): Promise<PackedDayResult> {
  return post("enquiries", {
    name: input.name,
    email: input.email,
    phone: input.phone ?? "",
    subject: input.subject,
    message: input.message,
    fields: Object.fromEntries(Object.entries(input.fields).filter(([, value]) => value)),
  });
}
