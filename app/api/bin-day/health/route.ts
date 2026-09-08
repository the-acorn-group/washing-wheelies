import { NextResponse, type NextRequest } from "next/server";
import { runBinDayHealthCheck } from "@/lib/cron";

// Probes every council bin-day adapter and emails the dev address if any have
// stopped returning a collection day, so a broken scraper is noticed before
// customers hit it. Scheduled from vercel.json; same CRON_SECRET protection as
// the other cron route.
export const dynamic = "force-dynamic";

// Several councils, probed live, each behind an 8s timeout. The default
// function budget isn't enough when one of them is being slow.
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const bearer = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    const provided = bearer || request.nextUrl.searchParams.get("secret");
    if (provided !== secret) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
  }

  const result = await runBinDayHealthCheck();
  return NextResponse.json(result, { status: result.ok ? 200 : 503 });
}
