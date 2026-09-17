import "server-only";

import { cookies } from "next/headers";
import { and, eq, gt, gte, isNull, lt, lte, ne } from "drizzle-orm";
import { getDb } from "./db";
import { bookingDrafts } from "./db/schema";
import { site } from "./site";
import type { BookingPlan } from "./booking-state";

// The booking flow's state lives in a database row, not the query string, so
// the URLs stay clean (/book/bins rather than a 200-character query). The row
// is found by a token held in an httpOnly cookie; the same token goes in
// resume emails, which is what lets someone pick the booking up on another
// device.
//
// Everything here degrades quietly: without DATABASE_URL there's no draft, and
// the steps fall back to sending people to the start rather than erroring.
//
// Next only allows cookie writes from Server Actions and Route Handlers, so
// the write helpers below (createDraft, writeDraft, adoptDraft, clearDraft)
// must only ever be called from those. Pages read, actions write.

export const DRAFT_COOKIE = "ww_booking";
const TTL_MS = 30 * 24 * 60 * 60 * 1000;

export type DraftState = {
  postcode: string;
  plan: BookingPlan;
  general: number;
  recycling: number;
  garden: number;
  food: number;
  /** "bin-day" | "date" */
  when: string;
  binDay: string;
  cleanDate: string;
  /** Chosen address from the council lookup. */
  addr: string;
  addrId: string;
  override: boolean;
  /** Set once submitted, so /book/done can render a receipt without params. */
  completed?: {
    ref: string;
    firstName: string;
    collectionDay: string;
    totalPerClean: number;
  };
};

export const EMPTY_DRAFT: DraftState = {
  postcode: "",
  plan: "monthly",
  general: 0,
  recycling: 0,
  garden: 0,
  food: 0,
  when: "",
  binDay: "",
  cleanDate: "",
  addr: "",
  addrId: "",
  override: false,
};

/** The stored JSON is ours, but re-validate: it's cheap and rows outlive code. */
function parseState(raw: string): DraftState {
  try {
    const parsed = JSON.parse(raw) as Partial<DraftState>;
    return {
      ...EMPTY_DRAFT,
      ...parsed,
      plan: parsed.plan === "one-off" ? "one-off" : "monthly",
      general: Number(parsed.general) || 0,
      recycling: Number(parsed.recycling) || 0,
      garden: Number(parsed.garden) || 0,
      food: Number(parsed.food) || 0,
      override: Boolean(parsed.override),
    };
  } catch {
    return { ...EMPTY_DRAFT };
  }
}

function mintToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

const COOKIE_OPTIONS = {
  path: "/book",
  maxAge: Math.floor(TTL_MS / 1000),
  sameSite: "lax",
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
} as const;

async function setCookie(token: string) {
  (await cookies()).set(DRAFT_COOKIE, token, COOKIE_OPTIONS);
}

async function readToken(): Promise<string> {
  return (await cookies()).get(DRAFT_COOKIE)?.value ?? "";
}

/** Read the current draft, or null when there isn't a live one. */
export async function readDraft(): Promise<{ token: string; state: DraftState } | null> {
  return readDraftByToken(await readToken());
}

/** Read a draft by token, used by the resume route before any cookie exists. */
export async function readDraftByToken(
  token: string,
): Promise<{ token: string; state: DraftState } | null> {
  if (!token) return null;
  try {
    const db = await getDb();
    if (!db) return null;

    const rows = await db
      .select({ state: bookingDrafts.state })
      .from(bookingDrafts)
      .where(and(eq(bookingDrafts.token, token), gt(bookingDrafts.expiresAt, new Date())))
      .limit(1);

    if (!rows[0]) return null;
    return { token, state: parseState(rows[0].state) };
  } catch (err) {
    console.error("[booking] draft read failed", err);
    return null;
  }
}

/**
 * Begin a brand-new draft, always on a fresh token, and point the cookie at
 * it. Distinct from writeDraft's create-if-missing: starting a second booking
 * must not reuse the first one's token, or a form still open on the first
 * would look current and quietly overwrite the second (see isStaleDraft).
 *
 * The superseded row is left to expire and be swept up by the cron, so any
 * resume link already emailed for it keeps working.
 */
export async function createDraft(
  patch: Partial<DraftState>,
  email = "",
): Promise<{ token: string; state: DraftState } | null> {
  try {
    const db = await getDb();
    if (!db) return null;

    const state: DraftState = { ...EMPTY_DRAFT, ...patch };
    const token = mintToken();

    await db.insert(bookingDrafts).values({
      token,
      state: JSON.stringify(state),
      email,
      expiresAt: new Date(Date.now() + TTL_MS),
    });

    await setCookie(token);
    return { token, state };
  } catch (err) {
    console.error("[booking] draft create failed", err);
    return null;
  }
}

/**
 * Merge a patch into the visitor's draft, creating one if needed, and make
 * sure the cookie points at it. Returns the resulting state, or null when
 * there's no database to write to.
 */
export async function writeDraft(
  patch: Partial<DraftState>,
  email = "",
): Promise<{ token: string; state: DraftState } | null> {
  try {
    const db = await getDb();
    if (!db) return null;

    const existing = await readDraft();
    const state: DraftState = { ...(existing?.state ?? EMPTY_DRAFT), ...patch };
    const expiresAt = new Date(Date.now() + TTL_MS);
    const token = existing?.token ?? mintToken();

    if (existing) {
      await db
        .update(bookingDrafts)
        .set({
          state: JSON.stringify(state),
          updatedAt: new Date(),
          expiresAt,
          // A new email is a new quote request: re-arm the reminder.
          ...(email ? { email, remindedAt: null } : {}),
        })
        .where(eq(bookingDrafts.token, token));
    } else {
      await db.insert(bookingDrafts).values({
        token,
        state: JSON.stringify(state),
        email,
        expiresAt,
      });
    }

    await setCookie(token);
    return { token, state };
  } catch (err) {
    console.error("[booking] draft write failed", err);
    return null;
  }
}

/**
 * Merge a patch into an existing draft without touching the cookie, so a page
 * render can persist a correction it just made (the one-off downgrade outside
 * the regular round's area). Does nothing when there's no live draft: the
 * cookie is what identifies it, and only an action can mint one.
 */
export async function updateDraft(patch: Partial<DraftState>): Promise<void> {
  try {
    const db = await getDb();
    if (!db) return;

    const existing = await readDraft();
    if (!existing) return;

    await db
      .update(bookingDrafts)
      .set({
        state: JSON.stringify({ ...existing.state, ...patch }),
        updatedAt: new Date(),
      })
      .where(eq(bookingDrafts.token, existing.token));
  } catch (err) {
    console.error("[booking] draft update failed", err);
  }
}

/**
 * True when a form was rendered against a draft that is no longer the current
 * one, i.e. another tab (or an adopted resume link) has since taken over.
 *
 * One browser holds one draft, so two tabs booking different addresses would
 * otherwise merge into a single row and submit a mixture of the two, silently.
 * Every form carries the token it was rendered with so the write can be
 * refused instead.
 *
 * A missing token means the form predates this check, and a missing cookie is
 * the no-draft case handled elsewhere; neither counts as a conflict.
 */
export async function isStaleDraft(submittedToken: string): Promise<boolean> {
  if (!submittedToken) return false;
  const current = await readToken();
  return Boolean(current) && current !== submittedToken;
}

/** Point this browser at an existing draft, the emailed-resume entry point. */
export async function adoptDraft(token: string) {
  await setCookie(token);
}

/** Forget the draft once the booking is finished. */
export async function clearDraft() {
  const jar = await cookies();
  const token = jar.get(DRAFT_COOKIE)?.value;
  jar.delete({ name: DRAFT_COOKIE, path: "/book" });
  if (!token) return;
  try {
    const db = await getDb();
    if (db) await db.delete(bookingDrafts).where(eq(bookingDrafts.token, token));
  } catch (err) {
    console.error("[booking] draft delete failed", err);
  }
}

/** Absolute resume URL for emails, same token the cookie uses. */
export function resumeUrl(token: string): string {
  return `${site.url}/book/resume?t=${token}`;
}

/**
 * Furthest step the draft has reached, for the resume card and for dropping
 * someone back in from an email. Deliberately conservative: it never sends
 * anyone past a step that still has unanswered questions.
 */
export function resumeStep(state: DraftState): { href: string; label: string } {
  if (!state.postcode) return { href: "/book", label: "Postcode" };
  if (state.general + state.recycling + state.garden + state.food === 0) {
    return { href: "/book/bins", label: "Your bins" };
  }
  if (!state.when || (!state.binDay && !state.cleanDate)) {
    return { href: "/book/when", label: "Clean day" };
  }
  return { href: "/book/details", label: "Your details" };
}

/**
 * Where to send someone who reached a booking step with no draft.
 *
 * Links sent before the flow moved its state into a draft carried it in the
 * query string, so a stale one is recognisable. Those people get the "link
 * expired" notice rather than being silently dumped at the start wondering
 * where their booking went; everyone else just starts at step 1.
 */
export function noDraftDestination(params: { postcode?: string; plan?: string }): string {
  return params.postcode !== undefined || params.plan !== undefined ? "/book/expired" : "/book";
}

/** Housekeeping for the nightly cron, drop drafts nobody came back for. */
export async function pruneExpiredDrafts(): Promise<number> {
  try {
    const db = await getDb();
    if (!db) return 0;
    const result = await db
      .delete(bookingDrafts)
      .where(lt(bookingDrafts.expiresAt, new Date()))
      .returning({ token: bookingDrafts.token });
    return result.length;
  } catch (err) {
    console.error("[booking] pruning expired drafts failed", err);
    return 0;
  }
}

export type AbandonedDraft = { token: string; email: string; postcode: string };

/**
 * Drafts to send the abandoned-booking reminder for: someone emailed
 * themselves a quote, so we have an address, then went quiet for an hour
 * without finishing. Older than a week and the moment has passed. Each is
 * reminded once (markDraftReminded).
 */
export async function listAbandonedDrafts(): Promise<AbandonedDraft[]> {
  const db = await getDb();
  if (!db) return [];
  const now = Date.now();
  const rows = await db
    .select({ token: bookingDrafts.token, email: bookingDrafts.email, state: bookingDrafts.state })
    .from(bookingDrafts)
    .where(
      and(
        ne(bookingDrafts.email, ""),
        isNull(bookingDrafts.remindedAt),
        lte(bookingDrafts.updatedAt, new Date(now - 60 * 60 * 1000)),
        gte(bookingDrafts.updatedAt, new Date(now - 7 * 24 * 60 * 60 * 1000)),
        gt(bookingDrafts.expiresAt, new Date(now)),
      ),
    )
    .limit(100);

  return rows.flatMap((row) => {
    const state = parseState(row.state);
    if (state.completed) return [];
    return [{ token: row.token, email: row.email, postcode: state.postcode }];
  });
}

export async function markDraftReminded(token: string): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.update(bookingDrafts).set({ remindedAt: new Date() }).where(eq(bookingDrafts.token, token));
}
