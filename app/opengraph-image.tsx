import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const alt =
  "Washing Wheelies · doorstep wheelie bin cleaning across Berkshire, Hampshire & Surrey";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

async function loadFont(file: string) {
  return readFile(join(process.cwd(), "node_modules/@fontsource/manrope/files", file));
}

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

export default async function Image() {
  const [regular, logo] = await Promise.all([
    loadFont("manrope-latin-400-normal.woff"),
    loadLogo(),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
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
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo} alt="" width={780} height={412} />

        <div
          style={{
            fontSize: 30,
            opacity: 0.85,
            marginTop: 36,
            textAlign: "center",
          }}
        >
          Berkshire · Hampshire · Surrey
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Manrope", data: regular, weight: 400, style: "normal" }],
    },
  );
}
