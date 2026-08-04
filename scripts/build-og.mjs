#!/usr/bin/env node
// Pre-renders the site-wide Open Graph card to public/og.png.
//
// This was app/opengraph-image.tsx — a next/og route that rendered the image
// on demand. The card takes no dynamic input (it's one image for the whole
// site), so rendering it once at build time is strictly better on Workers: no
// runtime image service, no Satori/resvg in the Worker bundle, and the file is
// served as a plain static asset.
//
// Run with `npm run og` after changing the logo or the strapline, and commit
// the result.

import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";

const WIDTH = 1200;
const HEIGHT = 630;
const OUT = join(process.cwd(), "public", "og.png");

async function loadLogoDataUri() {
  const svg = await readFile(join(process.cwd(), "src", "assets", "logo-full.svg"), "utf8");
  // Recolour to read on the green card: knock the WW badge back to the
  // background green first, then flip the green ink to cream.
  const cream = svg.replaceAll("#eae6d6", "#006938").replaceAll("#006837", "#eae6d6");
  return `data:image/svg+xml;base64,${Buffer.from(cream).toString("base64")}`;
}

const card = (logo) => ({
  type: "div",
  props: {
    style: {
      width: "100%",
      height: "100%",
      background: "#006938",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      padding: "72px",
      color: "#ffffff",
      fontFamily: "Manrope",
    },
    children: [
      { type: "img", props: { src: logo, alt: "", width: 780, height: 412 } },
      {
        type: "div",
        props: {
          style: { fontSize: 30, opacity: 0.85, marginTop: 36, textAlign: "center" },
          children: "Berkshire · Hampshire · Surrey",
        },
      },
    ],
  },
});

async function main() {
  const [regular, logo] = await Promise.all([
    readFile(join(process.cwd(), "node_modules/@fontsource/manrope/files/manrope-latin-400-normal.woff")),
    loadLogoDataUri(),
  ]);

  const svg = await satori(card(logo), {
    width: WIDTH,
    height: HEIGHT,
    fonts: [{ name: "Manrope", data: regular, weight: 400, style: "normal" }],
  });

  const png = new Resvg(svg, { fitTo: { mode: "width", value: WIDTH } }).render().asPng();
  await writeFile(OUT, png);

  console.log(`Wrote ${OUT} (${WIDTH}x${HEIGHT}, ${(png.length / 1024).toFixed(1)}kB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
