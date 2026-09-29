import * as Sentry from "@sentry/nextjs";

const dsn = "https://542f42f87d74e919632087bd8feb6d32@o4512168706899968.ingest.de.sentry.io/4512168712863824";

Sentry.init({
  dsn,
  enabled:
    process.env.NODE_ENV === "production" && !process.env.NEXT_PUBLIC_SENTRY_DISABLED,
  tracesSampleRate: process.env.NODE_ENV === "production" ? 0.1 : 1.0,
  // No PII: sendDefaultPii was replaced by dataCollection in SDK v11.
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
  },
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
