import { expect, test as base, type Page } from "@playwright/test";

const MOCK = "http://127.0.0.1:4417";

export type PackedDayRequest = { path: string; auth?: string; body: Record<string, unknown> };

/** Packed Day is mocked by e2e/mock-packed-day.mjs, started by playwright.config.ts. */
export const packedDay = {
  async reset(options: { fail?: boolean } = {}) {
    await fetch(`${MOCK}/__reset${options.fail ? "?fail=1" : ""}`);
  },
  async requests(): Promise<PackedDayRequest[]> {
    return (await fetch(`${MOCK}/__requests`)).json();
  },
};

/** Console errors and uncaught exceptions seen by the page. */
export function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`console: ${msg.text()}`);
  });
  return errors;
}

const errorLog = new WeakMap<Page, string[]>();

export const test = base.extend<{ errors: string[] }>({
  page: async ({ page }, provide) => {
    // Vercel Analytics / Speed Insights scripts only exist on Vercel; stub them
    // so their 404s are not mistaken for site errors.
    await page.route("**/_vercel/**", (route) =>
      route.fulfill({ status: 200, contentType: "application/javascript", body: "" }),
    );
    errorLog.set(page, collectErrors(page));
    await provide(page);
  },
  errors: async ({ page }, provide) => {
    await provide(errorLog.get(page)!);
  },
});

export { expect };
