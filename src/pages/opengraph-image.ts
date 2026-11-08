import type { APIRoute } from "astro";
import type { ReactNode } from "react";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Resvg } from "@resvg/resvg-js";
import satori from "satori";

/**
 * The share image every page points at, drawn once at build time with satori
 * and resvg (in Node: resvg is native, so it never reaches the Worker). Files are
 * read from the project root, as the build bundles this file elsewhere.
 */
export const prerender = true;

const WIDTH = 1200;
const HEIGHT = 630;

async function loadLogo() {
  const svg = await readFile(join(process.cwd(), "src/assets/logo-full.svg"), "utf8");
  // Recolour to read on the green card: knock the WW badge back to the
  // background green first, then flip the green ink to cream.
  const cream = svg.replaceAll("#eae6d6", "#006938").replaceAll("#006837", "#eae6d6");
  return `data:image/svg+xml;base64,${Buffer.from(cream).toString("base64")}`;
}

export const GET: APIRoute = async () => {
  const [regular, logo] = await Promise.all([
    readFile(join(process.cwd(), "node_modules/@fontsource/manrope/files/manrope-latin-400-normal.woff")),
    loadLogo(),
  ]);

  const svg = await satori(
    {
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
      // satori takes React elements; a plain object of the same shape keeps
      // JSX out of a .ts file.
    } as unknown as ReactNode,
    { width: WIDTH, height: HEIGHT, fonts: [{ name: "Manrope", data: regular, weight: 400, style: "normal" }] },
  );

  const png = new Resvg(svg, { fitTo: { mode: "width", value: WIDTH } }).render().asPng();
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png" } });
};
