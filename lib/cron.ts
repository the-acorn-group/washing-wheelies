import { probeBinDayAdapters } from "./bin-day";
import { listAbandonedDrafts, markDraftReminded, pruneExpiredDrafts, resumeUrl } from "./booking-session";
import { sendBinDayAlert, sendResumeLink } from "./email";

// The two scheduled jobs, as plain functions. Vercel Cron (the "crons" block
// in vercel.json) calls the route handlers that wrap them, and those same
// routes can be hit by hand. Both paths go over HTTP, so both are gated by
// CRON_SECRET, see the routes under app/api/cron and app/api/bin-day/health.

export type AbandonedResult = { candidates: number; sent: number };

/**
 * Abandoned-booking recovery: find visitors who asked for a resume link but
 * never finished, and email them the link once.
 */
export async function runAbandonedBookingReminders(): Promise<AbandonedResult> {
  const drafts = await listAbandonedDrafts();
  let sent = 0;

  for (const draft of drafts) {
    try {
      await sendResumeLink({
        to: draft.email,
        url: resumeUrl(draft.token),
        postcode: draft.postcode,
      });
      await markDraftReminded(draft.token);
      sent++;
    } catch (err) {
      console.error("[cron] abandoned reminder failed", err);
    }
  }

  return { candidates: drafts.length, sent };
}

export type BinDayHealth = {
  ok: boolean;
  results: Awaited<ReturnType<typeof probeBinDayAdapters>>;
  prunedDrafts: number;
};

/**
 * Probe every council bin-day adapter and email the dev address if any have
 * stopped returning a collection day, so a broken scraper is noticed before
 * customers hit it.
 */
export async function runBinDayHealthCheck(): Promise<BinDayHealth> {
  const results = await probeBinDayAdapters();
  const broken = results.filter((r) => !r.ok);

  if (broken.length) {
    await sendBinDayAlert(broken);
  }

  // Piggy-backed housekeeping: clear out emailed resume links nobody came
  // back for. Cheap, and it keeps the table from growing without bound.
  const prunedDrafts = await pruneExpiredDrafts();

  return { ok: broken.length === 0, results, prunedDrafts };
}
