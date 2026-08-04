// Shared helpers for the booking-resume draft. The draft lives in a cookie
// (not localStorage) so the /book server render can decide whether to lead
// with the resume card — no client-side swap, no flash.
//
// Under Next this was written from the browser by SaveProgress/ClearProgress
// leaf components. Every booking step renders on the server here, so the
// cookie is written server-side instead (see saveDraft/clearDraft below) —
// one fewer client component, and the resume flow now works with JS disabled.

import type { APIContext } from "astro";

export const DRAFT_COOKIE = "ww_booking_draft";
export const DRAFT_MAX_AGE_S = 7 * 24 * 60 * 60;

export type BookingDraft = { href: string; label: string; postcode: string; at: number };

export function serializeDraft(draft: BookingDraft): string {
  return encodeURIComponent(JSON.stringify(draft));
}

export function parseDraft(raw: string | undefined): BookingDraft | null {
  if (!raw) return null;
  try {
    const draft = JSON.parse(decodeURIComponent(raw)) as BookingDraft;
    if (!draft || typeof draft.href !== "string") return null;
    // The cookie is client-writable, so only trust a booking-flow path for the
    // resume link (guards the Link against an injected off-site href).
    if (!draft.href.startsWith("/book")) return null;
    if (!Number.isFinite(draft.at) || Date.now() - draft.at > DRAFT_MAX_AGE_S * 1000) {
      return null;
    }
    return {
      href: draft.href,
      label: typeof draft.label === "string" ? draft.label : "",
      postcode: typeof draft.postcode === "string" ? draft.postcode : "",
      at: draft.at,
    };
  } catch {
    return null;
  }
}

export function samePostcode(a: string, b: string) {
  return a.toUpperCase().replace(/\s+/g, "") === b.toUpperCase().replace(/\s+/g, "");
}

// --- server-side cookie access ---------------------------------------------
// `encode` is overridden because serializeDraft already percent-encodes the
// value; letting Astro encode again would break parseDraft's single decode.

const COOKIE_OPTIONS = {
  path: "/book",
  maxAge: DRAFT_MAX_AGE_S,
  sameSite: "lax",
  encode: (value: string) => value,
} as const;

/** Record where the visitor got to, so /book can offer to resume. */
export function saveDraft(context: APIContext, label: string) {
  const { pathname, search } = context.url;
  const postcode = context.url.searchParams.get("postcode") ?? "";
  const value = serializeDraft({ href: pathname + search, label, postcode, at: Date.now() });
  context.cookies.set(DRAFT_COOKIE, value, COOKIE_OPTIONS);
}

/** Drop the draft once a booking is finished (or abandoned deliberately). */
export function clearDraft(context: APIContext) {
  context.cookies.delete(DRAFT_COOKIE, { path: "/book" });
}

/** Read and validate the draft from the request cookies. */
export function readDraft(context: APIContext): BookingDraft | null {
  return parseDraft(context.cookies.get(DRAFT_COOKIE)?.value);
}
