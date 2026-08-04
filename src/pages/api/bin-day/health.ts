import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { runBinDayHealthCheck } from "@/lib/cron";

// Manual trigger for the council bin-day adapter health check. The scheduled
// run goes through scheduled() in src/worker.ts; this endpoint is for looking
// at current status on demand. Same CRON_SECRET protection as the other cron
// route.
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

  const result = await runBinDayHealthCheck();
  return Response.json(result, { status: result.ok ? 200 : 503 });
};
