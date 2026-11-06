/**
 * Shared Sentry settings for the browser (sentry.client.config.ts) and the
 * Worker (src/worker.ts), so the two cannot drift apart.
 */
export const sentryDsn =
  "https://542f42f87d74e919632087bd8feb6d32@o4512168706899968.ingest.de.sentry.io/4512168712863824";

/**
 * Only production builds report, and a build can opt out with
 * PUBLIC_SENTRY_DISABLED (CI and the e2e run do).
 */
export const sentryEnabled = import.meta.env.PROD && !import.meta.env.PUBLIC_SENTRY_DISABLED;

export const tracesSampleRate = import.meta.env.PROD ? 0.1 : 1.0;

/** No PII: sendDefaultPii was replaced by dataCollection in SDK v11. */
export const dataCollection = {
  userInfo: false,
  cookies: false,
  httpHeaders: false,
  httpBodies: [],
  urlQueryParams: false,
};
