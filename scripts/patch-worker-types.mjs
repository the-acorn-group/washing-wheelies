#!/usr/bin/env node
// `wrangler types` emits the full workerd runtime types into the global scope,
// where a handful of them shadow standard types the rest of the project needs:
//
//   ImageMetadata  Cloudflare Images. Shadows Astro's ImageMetadata — the type
//                  every `import img from "./x.jpg"` resolves to — so
//                  <Image src={...}> stops typechecking.
//   Element        HTMLRewriter's element handle. Shadows the DOM's Element,
//                  so document.querySelectorAll() in any client <script>
//                  comes back as something without HTMLElement's properties.
//   Comment, Text  The other two HTMLRewriter node handles, same problem.
//
// This site uses neither Cloudflare Images (the adapter runs imageService
// build:"compile" / runtime:"passthrough", so images are optimised at build
// time and served as static assets) nor HTMLRewriter, so renaming them out of
// the way costs nothing. Everything else — D1Database, ExportedHandler,
// ScheduledController — stays global, which drizzle-orm/d1 and src/worker.ts
// both rely on.
//
// Run automatically by `npm run cf:types`; rerun that after changing
// wrangler.jsonc.

import { readFileSync, writeFileSync } from "node:fs";

const FILE = "worker-configuration.d.ts";
const MARKER = "// patched by scripts/patch-worker-types.mjs";

// Target names are deliberately Workerd-prefixed: the generated file already
// contains an unrelated `HTMLRewriterElement`, so renaming into that would
// have swapped one collision for another.
const RENAMES = {
  ImageMetadata: "WorkerdImagesMetadata",
  Element: "WorkerdRewriterElement",
  Comment: "WorkerdRewriterComment",
  Text: "WorkerdRewriterText",
};

const source = readFileSync(FILE, "utf8");

if (source.startsWith(MARKER)) {
  console.log(`${FILE}: already patched`);
  process.exit(0);
}

for (const to of Object.values(RENAMES)) {
  if (new RegExp(`\\b${to}\\b`).test(source)) {
    console.error(`${FILE}: ${to} already exists — pick a different rename target.`);
    process.exit(1);
  }
}

let patched = source;
const applied = [];

for (const [from, to] of Object.entries(RENAMES)) {
  // Whole-word only, so `Element` is renamed but `HTMLRewriterElement`,
  // `ElementContentHandlers` or any other identifier containing it is left
  // alone.
  const pattern = new RegExp(`\\b${from}\\b`, "g");
  const count = (patched.match(pattern) ?? []).length;
  if (count === 0) continue;
  patched = patched.replaceAll(pattern, to);
  applied.push(`${from} -> ${to} (${count})`);
}

if (applied.length === 0) {
  console.log(`${FILE}: nothing to patch`);
  process.exit(0);
}

writeFileSync(FILE, `${MARKER}\n${patched}`, "utf8");
console.log(`${FILE}: renamed ${applied.join(", ")}`);
