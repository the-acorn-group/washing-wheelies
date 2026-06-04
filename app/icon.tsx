import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default async function Icon() {
  const bold = await readFile(
    join(
      process.cwd(),
      "node_modules/@fontsource/manrope/files/manrope-latin-700-normal.woff",
    ),
  );

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#006938",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#ffffff",
          fontFamily: "Manrope",
          fontSize: 18,
          fontWeight: 700,
          letterSpacing: -1,
        }}
      >
        WW
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Manrope", data: bold, weight: 700, style: "normal" }],
    },
  );
}
