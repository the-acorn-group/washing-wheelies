import { NextRequest, NextResponse } from "next/server";
import { listAbandonedDrafts, markAbandonedReminded } from "@/lib/crm";
import { sendResumeLink } from "@/lib/email";

// Abandoned-booking recovery. Runs on a schedule (see vercel.json): finds
// visitors who asked for a resume link but never finished, and emails them the
// link once. Protected by CRON_SECRET — Vercel Cron sends it as a Bearer token;
// a manual run can pass ?secret=. Without the env set the route is open, so it
// MUST be configured in production.
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const bearer = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    const provided = bearer || request.nextUrl.searchParams.get("secret");
    if (provided !== secret) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
  }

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

  return NextResponse.json({ candidates: drafts.length, sent });
}
