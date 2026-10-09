import { expect, test } from "./fixtures";

const PAGES = ["/", "/commercial", "/contact", "/areas", "/areas/woking", "/book", "/book/start?postcode=KT16%208AA&plan=monthly", "/privacy", "/terms", "/cookies"];

test.describe("accessibility sanity", () => {
  for (const path of PAGES) {
    test(`${path}: landmarks, one h1, labelled controls, alt text, no console errors`, async ({ page, errors }) => {
      await page.goto(path);

      await expect(page.locator("header")).toHaveCount(1);
      await expect(page.locator("main")).toHaveCount(1);
      await expect(page.locator("footer")).toHaveCount(1);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      await expect(page.locator("html")).toHaveAttribute("lang", "en-GB");

      // Every image has an alt attribute (empty is fine for decorative ones).
      const missingAlt = await page.locator("img:not([alt])").count();
      expect(missingAlt, "images without alt").toBe(0);

      // Every visible form control has an accessible name.
      const unlabelled = await page
        .locator("input:not([type=hidden]):not([type=range]), select, textarea")
        .evaluateAll((els) =>
          els
            .filter((el) => {
              const e = el as HTMLInputElement;
              return !(e.labels && e.labels.length) && !e.getAttribute("aria-label") && !e.getAttribute("aria-labelledby");
            })
            .map((el) => (el as HTMLInputElement).name),
        );
      expect(unlabelled, "unlabelled controls").toEqual([]);

      expect(errors).toEqual([]);
    });
  }
});

test.describe("mobile viewport", () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

  test("home has no horizontal overflow and the desktop nav is hidden", async ({ page, errors }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("header nav").first()).toBeHidden();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });

  test("the menu opens, navigates and closes", async ({ page }) => {
    await page.goto("/");
    const open = page.getByRole("button", { name: "Open menu" });
    await open.click();
    await expect(open).toHaveAttribute("aria-expanded", "true");

    await page.locator("#mobile-menu-panel").getByRole("link", { name: /Contact/ }).click();
    await expect(page).toHaveURL(/\/contact$/);
    await expect(page.getByRole("button", { name: "Open menu" })).toHaveAttribute("aria-expanded", "false");
  });

  test("the contact form is usable on a phone", async ({ page }) => {
    await page.goto("/contact");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    await expect(page.getByRole("button", { name: /Send message/ })).toBeVisible();
  });
});
