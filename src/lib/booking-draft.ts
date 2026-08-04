// Shared, server-safe helpers for the booking-resume draft. The draft lives in
// a cookie (not localStorage) so the /book server render can decide whether to
// lead with the resume card — no client-side swap, no flash. Written from the
// browser by the SaveProgress/ClearProgress leaf components; read server-side
// on /book.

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
