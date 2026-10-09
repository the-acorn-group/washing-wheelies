import { expect, packedDay, test } from "./fixtures";

/**
 * The booking is two steps here: the postcode check on /book, which decides
 * the plans on offer, and then Washing Wheelies' booking form from Packed Day,
 * drawn on /book/start by @packedday/booking. The form's own steps are Packed
 * Day's to test; what this site owns is getting people there with the
 * postcode and plan, keeping the regular round to where it runs, the old
 * wizard's paths still leading somewhere, and a booking reaching Packed Day.
 * Packed Day here is the mock (see mock-packed-day.mjs), with a form shaped
 * like the real one.
 */

const form = (page: import("@playwright/test").Page) => page.locator(".packed-booking");
const summary = (page: import("@playwright/test").Page) => page.locator('aside[aria-label="Your booking"]');

test.beforeEach(async () => {
  await packedDay.reset();
});

test("the home postcode check reaches /book and offers both plans where the round runs", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Check your postcode").fill("KT16 8AA");
  await page.locator('form[action="/book"]').first().getByRole("button", { name: "Check" }).click();

  await expect(page).toHaveURL(/\/book\?postcode=KT16(\+|%20)8AA/);
  await expect(page.getByText(/Great news, we cover KT16 8AA/)).toBeVisible();
  await expect(page.getByRole("link", { name: /Regular clean, every 4 weeks/ })).toHaveAttribute(
    "href",
    "/book/start?postcode=KT16+8AA&plan=monthly",
  );
  await expect(page.getByRole("link", { name: "Just a one-off clean" })).toHaveAttribute(
    "href",
    "/book/start?postcode=KT16+8AA&plan=one-off",
  );
});

test("picking the regular round opens Packed Day's form with the plan and two bins filled in", async ({ page, errors }) => {
  await page.goto("/book?postcode=KT16%208AA");
  await page.getByRole("link", { name: /Regular clean, every 4 weeks/ }).click();

  await expect(page).toHaveURL(/\/book\/start\?postcode=KT16\+8AA&plan=monthly$/);
  await expect(page).toHaveTitle(/^Book a clean/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your bins and your clean day");
  // The plan and the bins answer the first step, so it opens on the second.
  await expect(form(page)).toContainText("Step 2 of 3");
  await expect(summary(page)).toContainText("Regular clean, every 4 weeks");
  await expect(summary(page)).toContainText("1 general waste, 1 recycling");
  await expect(summary(page)).toContainText("£10");
  expect(errors).toEqual([]);
});

test("the regular round is never offered where it doesn't run", async ({ page }) => {
  // GU51 is Hart: covered for one-offs, not on the round.
  await page.goto("/book/start?postcode=GU51%203AA&plan=monthly");
  await expect(summary(page)).toContainText("Just a one-off clean");
  await expect(summary(page)).toContainText("£15");
});

test("a postcode we don't cover goes back to the check", async ({ page }) => {
  await page.goto("/book/start?postcode=SW1A%201AA&plan=monthly");
  await expect(page).toHaveURL(/\/book\?postcode=SW1A(\+|%20)1AA$/);
  await expect(page.getByText(/We don.t cover SW1A 1AA/)).toBeVisible();

  await page.goto("/book/start");
  await expect(page).toHaveURL(/\/book$/);
});

test("the old wizard's step paths land on the postcode check, keeping the query", async ({ request }) => {
  for (const step of ["bins", "when", "details", "done", "resume", "expired"]) {
    const res = await request.get(`/book/${step}?postcode=KT16`, { maxRedirects: 0 });
    expect(res.status(), step).toBe(308);
    expect(res.headers().location, step).toBe("/book?postcode=KT16");
  }
});

test("a booking is sent to Packed Day and confirmed on screen", async ({ page }) => {
  await page.goto("/book/start?postcode=KT16%208AA&plan=monthly");
  const booking = form(page);

  await expect(booking).toContainText("Step 2 of 3");
  await booking.getByText("Tuesday", { exact: true }).click();
  await booking.getByRole("button", { name: "Continue" }).click();

  await expect(booking).toContainText("Step 3 of 3");
  await expect(booking.getByLabel("Postcode")).toHaveValue("KT16 8AA");
  await booking.getByLabel("Name").fill("Sam Smith");
  await booking.getByLabel("Email").fill("sam@example.com");
  await booking.getByLabel("Phone").fill("07000 000000");
  await booking.getByLabel("Address").fill("1 High Street, Chertsey");
  await booking.getByRole("button", { name: "Request" }).click();

  await expect(booking).toContainText("Thanks, Sam.");
  const [sent] = (await packedDay.requests()).filter((r) => r.path === "/api/book/washing-wheelies");
  expect(sent.body).toMatchObject({
    q_plan: "monthly",
    q_bins: "general:1,recycling:1",
    q_binday: "2",
    email: "sam@example.com",
    postcode: "KT16 8AA",
  });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

  test("the form fits the screen", async ({ page, errors }) => {
    await page.goto("/book/start?postcode=KT16%208AA&plan=one-off");
    await expect(form(page)).toContainText("Step 2 of");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
});
