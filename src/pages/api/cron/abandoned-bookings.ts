import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { runAbandonedBookingReminders } from "@/lib/cron";

// Manual trigger for the abandoned-booking recovery job. The scheduled run is
// driven by a Cloudflare Cron Trigger straight into scheduled() in
// src/worker.ts — it no longer goes over HTTP at all, so this endpoint exists
// purely so the job can be run and inspected by hand.
//
// Protected by CRON_SECRET: send it as a Bearer token or ?secret=. Without the
// secret set the route is open, so it MUST be configured in production.
export const prerender = false;

export const GET: APIRoute = async ({ request, url }) => {
  const secret = env.CRON_SECRET;
  if (secret) {
    const bearer = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    const provided = bearer || url.searchParams.get("secret");
    if (provided !== secret) {
      return Response.json({ error: "unauthorized" }, { status: 401 });
    }
  }

  return Response.json(await runAbandonedBookingReminders());
};
