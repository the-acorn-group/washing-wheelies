/// <reference types="astro/client" />

interface ImportMetaEnv {
  /** Cloudflare Web Analytics site token; the beacon is left out when unset. */
  readonly PUBLIC_CF_BEACON_TOKEN?: string;
  /** Any value turns Sentry off for this build (CI and e2e set it). */
  readonly PUBLIC_SENTRY_DISABLED?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
