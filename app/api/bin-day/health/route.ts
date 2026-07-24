import { NextRequest, NextResponse } from "next/server";
import { probeBinDayAdapters } from "@/lib/bin-day";
import { sendAdminPush } from "@/lib/push";

// Monitors the council bin-day adapters (see vercel.json for the schedule).
// Probes each one live and, if any have stopped returning a collection day,
// pushes an alert to the admin PWA so a broken scraper is noticed before
// customers do. Same CRON_SECRET protection as the other cron endpoints;
// callable manually with ?secret= to see current status.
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

  const results = await probeBinDayAdapters();
  const broken = results.filter((r) => !r.ok);

  if (broken.length) {
    await sendAdminPush({
      title: `Bin-day lookup down · ${broken.length} council${broken.length > 1 ? "s" : ""}`,
      body: broken.map((b) => `${b.district}: ${b.error}`).join(" · "),
      url: "/admin",
    });
  }

  return NextResponse.json(
    { ok: broken.length === 0, results },
    { status: broken.length ? 503 : 200 },
  );
}
