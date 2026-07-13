import { readFileSync } from "node:fs";
import { join } from "node:path";

// Inlined at build time: strip the XML prolog and dummy IDs (designer-tool
// leftovers) so two copies on the same page don't fight over duplicate IDs.
// The element is decorative — its surrounding link/button supplies the
// accessible name. Server-only (reads the filesystem); client components
// receive it as a ReactNode prop.
const raw = readFileSync(join(process.cwd(), "assets", "logo-full.svg"), "utf8")
  .replace(/<\?xml[^?]*\?>\s*/, "")
  .replace(/\sid="[^"]*"/g, "");

export function Logo({ className }: { className?: string }) {
  const markup = raw.replace(
    "<svg ",
    `<svg aria-hidden="true"${className ? ` class="${className}"` : ""} `,
  );
  return <span className="contents" dangerouslySetInnerHTML={{ __html: markup }} />;
}
