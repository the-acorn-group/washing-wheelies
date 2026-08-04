/// <reference types="astro/client" />
/// <reference path="../worker-configuration.d.ts" />

// Secrets are set with `wrangler secret put` (and in .dev.vars locally), so
// they never appear in wrangler.jsonc and aren't picked up by `wrangler types`.
// Declared here so `env` from "cloudflare:workers" is typed.
interface SiteSecrets {
  RESEND_API_KEY?: string;
  BETTER_AUTH_SECRET?: string;
  BETTER_AUTH_URL?: string;
  VAPID_PRIVATE_KEY?: string;
  CRON_SECRET?: string;
}

declare namespace Cloudflare {
  interface Env extends SiteSecrets {}
}

interface Env extends SiteSecrets {}

declare namespace App {
  interface Locals {
    user: import("better-auth").User | null;
    session: import("better-auth").Session | null;
  }
}
