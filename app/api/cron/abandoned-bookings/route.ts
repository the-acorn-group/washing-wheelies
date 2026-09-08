import { NextResponse, type NextRequest } from "next/server";
import { runAbandonedBookingReminders } from "@/lib/cron";

// Abandoned-booking recovery: finds visitors who asked for a resume link but
// never finished, and emails them the link once. Runs on a schedule (the
// "crons" block in vercel.json) and can be run by hand with the same secret.
//
// Protected by CRON_SECRET: Vercel Cron sends it as a Bearer token, a manual
// run can pass ?secret=. Without the env set the route is open, so it MUST be
// configured in production.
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

  return NextResponse.json(await runAbandonedBookingReminders());
}
