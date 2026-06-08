import type { APIRoute } from "astro";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import satori from "satori";
import { html } from "satori-html";
import { Resvg } from "@resvg/resvg-js";

const WIDTH = 1200;
const HEIGHT = 630;

async function loadLogo() {
  const svg = await readFile(
    join(process.cwd(), "public", "Washing-Wheelies-Full.svg"),
    "utf8",
  );
  // Recolour to read on the green card: knock the WW badge back to the
  // background green first, then flip the green ink to cream.
  const cream = svg
    .replaceAll("#eae6d6", "#006938")
    .replaceAll("#006837", "#eae6d6");
  return `data:image/svg+xml;base64,${Buffer.from(cream).toString("base64")}`;
}

export const GET: APIRoute = async () => {
  const [fontData, logo] = await Promise.all([
    readFile(
      join(
        process.cwd(),
        "node_modules/@fontsource/manrope/files/manrope-latin-400-normal.woff",
      ),
    ),
    loadLogo(),
  ]);

  const markup = html`
    <div
      style="width:100%;height:100%;background:#006938;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:72px;color:#ffffff;font-family:Manrope;"
    >
      <img src="${logo}" alt="" style="width:780px;height:412px;" />
      <div style="font-size:30px;opacity:0.85;margin-top:36px;text-align:center;">
        Berkshire · Hampshire · Surrey
      </div>
    </div>
  `;

  // satori-html returns a VNode that satori accepts at runtime but doesn't match
  // its React-flavoured type signature.
  const svg = await satori(markup as Parameters<typeof satori>[0], {
    width: WIDTH,
    height: HEIGHT,
    fonts: [{ name: "Manrope", data: fontData, weight: 400, style: "normal" }],
  });

  const png = new Resvg(svg, {
    fitTo: { mode: "width", value: WIDTH },
  })
    .render()
    .asPng();

  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png" },
  });
};
