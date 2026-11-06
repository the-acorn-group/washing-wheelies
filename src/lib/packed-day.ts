// Packed Day is the CRM: customers, the round, the inbox. The contact,
// commercial and waitlist forms end up there through its public API, keyed by
// PACKED_DAY_API_KEY, and this is the only file of ours that posts to it. (The
// booking form is Packed Day's own, drawn on /book by @packedday/booking,
// which books from the browser and needs no key.)
//
// A key only ever submits (it cannot read a customer back), so nothing here
// can leak data, and Packed Day only fills blanks on a customer it already
// has. Every call resolves to a result rather than throwing: a form treats
// "not accepted" as the cue to email the owner itself (see the actions), so a
// Packed Day outage costs a notification path, never a submission. Without the
// key every call is a logged miss, which lands on that same email path.

// Read per call rather than at import: on Workers, process.env is filled from
// the Worker's vars and secrets (nodejs_compat), and reading it late keeps
// that true wherever this module is first loaded.
//
// www, not the bare domain: that redirects, and fetch drops the Authorization
// header when a redirect changes host, so every call would arrive keyless.
const apiUrl = () => (process.env.PACKED_DAY_API_URL || "https://www.packed.day/api/v1").replace(/\/+$/, "");

/** Long enough for a cold function, short enough that a form never hangs. */
const TIMEOUT_MS = 8000;

export type PackedDayResult = { ok: true } | { ok: false; error: string };

async function post(path: string, body: Record<string, unknown>): Promise<PackedDayResult> {
  const apiKey = process.env.PACKED_DAY_API_KEY;
  if (!apiKey) {
    console.warn(`[packed-day] PACKED_DAY_API_KEY not set, not sending ${path}`);
    return { ok: false, error: "not-configured" };
  }

  try {
    const response = await fetch(`${apiUrl()}/${path}`, {
      method: "POST",
      headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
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

export function makeRef(prefix: "COM" | "MSG"): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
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
