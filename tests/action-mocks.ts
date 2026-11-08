import { vi } from "vitest";
import type { ActionResult } from "@/lib/form-state";

export function formData(entries: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(entries)) fd.set(k, v);
  return fd;
}

/** Run an action expected to redirect and return the URL it redirects to. */
export async function redirectTarget(run: () => Promise<ActionResult>): Promise<URL> {
  const result = await run();
  if ("redirect" in result) return new URL(result.redirect, "http://site.test");
  throw new Error(`expected the action to redirect, got ${JSON.stringify(result)}`);
}

export const silenceConsole = () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
};
