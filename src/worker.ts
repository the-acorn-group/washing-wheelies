import handler from "@astrojs/cloudflare/entrypoints/server";
import * as Sentry from "@sentry/cloudflare";
import { dataCollection, sentryDsn, sentryEnabled, tracesSampleRate } from "./sentry";

/**
 * The Worker entry: Astro's own handler, wrapped so that errors thrown while
 * handling a request (the forms, the booking page) reach Sentry. Wrapping it
 * here keeps the DSN and the "production builds only" rule in src/sentry.ts,
 * beside the browser's.
 */
export default Sentry.withSentry(
  () => ({
    dsn: sentryDsn,
    enabled: sentryEnabled,
    tracesSampleRate,
    dataCollection,
  }),
  handler,
);
