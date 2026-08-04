#!/usr/bin/env node
// `wrangler types` emits the full workerd runtime types, which include a global
// `interface ImageMetadata` for the Cloudflare Images binding. Astro also has a
// global `ImageMetadata` — the type every `import img from "./x.jpg"` resolves
// to — and Cloudflare's shadows it, so <Image src={...}> stops typechecking.
//
// This site doesn't use the Cloudflare Images binding at all (the adapter is
// configured with imageService build:"compile" / runtime:"passthrough", so
// images are optimised at build time and served as static assets). Renaming
// Cloudflare's version out of the way is therefore free, and keeps every other
// runtime type — D1Database, ExportedHandler, ScheduledController — available
// globally, which drizzle-orm/d1 and src/worker.ts both rely on.
//
// Run automatically by `npm run cf:types`; rerun that after changing
// wrangler.jsonc.

import { readFileSync, writeFileSync } from "node:fs";

const FILE = "worker-configuration.d.ts";
const FROM = "ImageMetadata";
const TO = "CloudflareImageMetadata";

const source = readFileSync(FILE, "utf8");

if (source.includes(TO)) {
  console.log(`${FILE}: already patched`);
  process.exit(0);
}

// Whole-word only, so ImageMetadata is renamed but e.g. ImageMetadataList or a
// substring inside another identifier is left alone.
const patched = source.replaceAll(new RegExp(`\\b${FROM}\\b`, "g"), TO);

if (patched === source) {
  console.log(`${FILE}: no ${FROM} found — nothing to patch`);
  process.exit(0);
}

writeFileSync(FILE, patched, "utf8");

const count = (source.match(new RegExp(`\\b${FROM}\\b`, "g")) ?? []).length;
console.log(`${FILE}: renamed ${count} occurrence(s) of ${FROM} -> ${TO}`);
