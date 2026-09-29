import { vi } from "vitest";

/** Stand-in for next/navigation's redirect(): it throws, like the real one. */
export class RedirectError extends Error {
  constructor(public readonly url: string) {
    super(`REDIRECT:${url}`);
  }
}

export const redirect = (url: string): never => {
  throw new RedirectError(url);
};

export function formData(entries: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(entries)) fd.set(k, v);
  return fd;
}

/** Run an action expected to redirect and return the URL it redirected to. */
export async function redirectTarget(run: () => Promise<unknown>): Promise<URL> {
  try {
    await run();
  } catch (err) {
    if (err instanceof RedirectError) return new URL(err.url, "http://site.test");
    throw err;
  }
  throw new Error("expected the action to redirect");
}

export const silenceConsole = () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
};
