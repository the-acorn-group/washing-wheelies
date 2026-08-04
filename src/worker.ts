import { handle } from "@astrojs/cloudflare/handler";
import { runAbandonedBookingReminders, runBinDayHealthCheck } from "@/lib/cron";

// Custom Worker entrypoint (wrangler.jsonc `main`). The adapter's own
// entrypoint only exports fetch; we re-export it and add scheduled() so
// Cloudflare Cron Triggers can drive the two jobs that used to be Vercel
// crons. The fetch handler must stay first so bindings and locals are set up
// for the rest of the Astro pipeline.
//
// Schedules are declared in wrangler.jsonc under `triggers.crons`; both fire
// this one handler, so we switch on which cron matched.
const ABANDONED_BOOKINGS = "0 * * * *";
const BIN_DAY_HEALTH = "0 7 * * *";

export default {
  fetch: handle,

  async scheduled(controller, _env, ctx) {
    switch (controller.cron) {
      case ABANDONED_BOOKINGS:
        ctx.waitUntil(
          runAbandonedBookingReminders()
            .then((r) => console.log("[cron] abandoned bookings", r))
            .catch((err) => console.error("[cron] abandoned bookings failed", err)),
        );
        break;

      case BIN_DAY_HEALTH:
        ctx.waitUntil(
          runBinDayHealthCheck()
            .then((r) => console.log("[cron] bin-day health", { ok: r.ok }))
            .catch((err) => console.error("[cron] bin-day health failed", err)),
        );
        break;

      default:
        console.warn("[cron] unrecognised schedule", controller.cron);
    }
  },
} satisfies ExportedHandler<Env>;
