import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const alt =
  "Washing Wheelies — doorstep wheelie bin cleaning across Berkshire, Hampshire & Surrey";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

async function loadFont(file: string) {
  return readFile(join(process.cwd(), "node_modules/@fontsource/manrope/files", file));
}

export default async function Image() {
  const [regular, bold] = await Promise.all([
    loadFont("manrope-latin-400-normal.woff"),
    loadFont("manrope-latin-700-normal.woff"),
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
          padding: "80px",
          color: "#ffffff",
          fontFamily: "Manrope",
        }}
      >
        <div
          style={{
            fontSize: 22,
            letterSpacing: 4,
            textTransform: "uppercase",
            opacity: 0.7,
            textAlign: "center",
            paddingLeft: 4,
          }}
        >
          Doorstep wheelie bin cleaning
        </div>

        <div
          style={{
            fontSize: 140,
            fontWeight: 700,
            lineHeight: 0.95,
            letterSpacing: -3,
            marginTop: 28,
            textAlign: "center",
          }}
        >
          Washing
        </div>
        <div
          style={{
            fontSize: 140,
            fontWeight: 700,
            lineHeight: 0.95,
            letterSpacing: -3,
            textAlign: "center",
          }}
        >
          Wheelies
        </div>

        <div
          style={{
            fontSize: 28,
            opacity: 0.85,
            marginTop: 40,
            textAlign: "center",
          }}
        >
          Berkshire · Hampshire · Surrey
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Manrope", data: regular, weight: 400, style: "normal" },
        { name: "Manrope", data: bold, weight: 700, style: "normal" },
      ],
    },
  );
}
