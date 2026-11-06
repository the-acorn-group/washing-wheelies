import * as Sentry from "@sentry/astro";
import { dataCollection, sentryDsn, sentryEnabled, tracesSampleRate } from "./src/sentry";

Sentry.init({
  dsn: sentryDsn,
  enabled: sentryEnabled,
  tracesSampleRate,
  integrations: [Sentry.browserTracingIntegration()],
  dataCollection,
});
