import { expect, test } from "./fixtures";

const TITLE_SUFFIX = "Washing Wheelies";

test.describe("home", () => {
  test("renders with the right title, h1 and no console errors", async ({ page, errors }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/^Washing Wheelies · Doorstep wheelie-bin cleaning/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Spotless wheelie bins");
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /wheelie-bin cleaning/i);
    expect(errors).toEqual([]);
  });

  test("postcode check hands the postcode to the booking page", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Check your postcode").fill("KT16 8AA");
    await page.locator("form[action=\"/book\"]").first().getByRole("button", { name: "Check" }).click();
    await expect(page).toHaveURL(/\/book\?postcode=KT16\+8AA|\/book\?postcode=KT16%208AA/);
    await expect(page).toHaveTitle(new RegExp(`Book a clean · ${TITLE_SUFFIX}`));
  });
});

test.describe("primary navigation", () => {
  const pages = [
    { link: "For businesses", url: /\/commercial$/, title: /^Commercial bin cleaning/, h1: /businesses/i },
    { link: "Contact", url: /\/contact$/, title: /^Contact/, h1: "Drop us a line" },
  ];

  for (const p of pages) {
    test(`header link "${p.link}" reaches its page`, async ({ page, errors }) => {
      await page.goto("/");
      await page.locator("header nav").getByRole("link", { name: p.link }).click();
      await expect(page).toHaveURL(p.url);
      await expect(page).toHaveTitle(p.title);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(p.h1);
      expect(errors).toEqual([]);
    });
  }

  test("in-page anchors scroll to the pricing and how-it-works sections", async ({ page }) => {
    await page.goto("/");
    await page.locator("header nav").getByRole("link", { name: "Pricing" }).click();
    await expect(page).toHaveURL(/\/#pricing$/);
    await expect(page.locator("#pricing")).toBeInViewport();
  });

  test("the logo returns home", async ({ page }) => {
    await page.goto("/contact");
    await page.getByRole("link", { name: "Washing Wheelies, home" }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("footer links reach the legal pages", async ({ page }) => {
    await page.goto("/");
    await page.locator("footer").getByRole("link", { name: "Privacy" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Privacy policy");
    await page.locator("footer").getByRole("link", { name: "Terms" }).click();
    await expect(page).toHaveURL(/\/terms$/);
  });

  test("areas pages render and unknown or retired towns redirect or 404", async ({ page }) => {
    await page.goto("/areas/woking");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Woking");

    // Retired towns 301 to the areas index rather than 404.
    await page.goto("/areas/reading");
    await expect(page).toHaveURL(/\/areas$/);

    const res = await page.goto("/areas/atlantis");
    expect(res?.status()).toBe(404);
  });
});

test.describe("booking start", () => {
  test("renders the postcode step without a database", async ({ page, errors }) => {
    await page.goto("/book");
    await expect(page).toHaveTitle(/^Book a clean/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Let’s check your postcode");
    await expect(page.getByRole("main")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("an unknown booking step sends a visitor without a draft back to the start", async ({ page }) => {
    await page.goto("/book/bins");
    await expect(page).toHaveURL(/\/book(\?|$)/);
  });
});

test.describe("404", () => {
  test("shows the branded not-found page with a 404 status", async ({ page }) => {
    const res = await page.goto("/definitely-not-a-page");
    expect(res?.status()).toBe(404);
    await expect(page).toHaveTitle(/^Page not found/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("couldn’t find that page");
    await page.getByRole("link", { name: "Back to home" }).click();
    await expect(page).toHaveURL(/\/$/);
  });
});

test.describe("technical endpoints", () => {
  test("robots and sitemap are served", async ({ request }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.ok()).toBe(true);
    expect(await robots.text()).toMatch(/sitemap/i);
    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.ok()).toBe(true);
    expect(await sitemap.text()).toContain("/areas/woking");
  });

  test("responses carry anti-framing security headers", async ({ request }) => {
    const res = await request.get("/");
    expect(res.headers()["x-frame-options"]).toBe("DENY");
    expect(res.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  });

  test("old admin and reply links redirect to Packed Day", async ({ request }) => {
    const res = await request.get("/reply/abc123", { maxRedirects: 0 });
    expect(res.status()).toBe(308);
    expect(res.headers().location).toMatch(/^https:\/\/www\.packed\.day\/reply\/.+\/abc123$/);
  });

  test("cron endpoints reject requests without the secret", async ({ request }) => {
    expect((await request.get("/api/cron/abandoned-bookings")).status()).toBe(401);
    expect((await request.get("/api/bin-day/health?secret=wrong")).status()).toBe(401);
  });
});
