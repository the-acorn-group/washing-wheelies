import { listAbandonedDrafts, markAbandonedReminded } from "./crm";
import { probeBinDayAdapters } from "./bin-day";
import { pruneExpiredDrafts } from "./booking-session";
import { sendBinDayAlert, sendResumeLink } from "./email";

// The two scheduled jobs, as plain functions. They're driven by Cloudflare
// Cron Triggers via the scheduled() handler in src/worker.ts (replacing the
// "crons" block in vercel.json). The API routes under /api/cron still exist so
// a job can be run by hand, but the scheduled path no longer goes over HTTP —
// which means it can't be hit by anyone else either.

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
        url: draft.draftUrl,
        postcode: draft.postcode,
      });
      await markAbandonedReminded(draft.id);
      sent++;
    } catch (err) {
      console.error("[cron] abandoned reminder failed", draft.id, err);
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
