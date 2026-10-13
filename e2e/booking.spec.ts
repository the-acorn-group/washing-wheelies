import { expect, packedDay, test } from "./fixtures";

/**
 * The booking is Washing Wheelies' booking form from Packed Day, drawn on
 * /book by @packedday/booking. It asks the postcode first and decides who it
 * takes and which plans they get; the site makes no check of its own. The
 * form's own steps are Packed Day's to test; what this site owns is getting
 * people there with the postcode (and a plan) handed over, the old paths still
 * leading somewhere, and a booking reaching Packed Day. Packed Day here is the
 * mock (see mock-packed-day.mjs), with a form shaped like the real one.
 */

const form = (page: import("@playwright/test").Page) => page.locator(".packed-booking");
const summary = (page: import("@playwright/test").Page) => page.locator('aside[aria-label="Your booking"]');
/** How many of one bin the form's count question shows, between its − and +. */
const count = (page: import("@playwright/test").Page, bin: string) =>
  form(page).getByRole("button", { name: `One fewer ${bin}` }).locator("xpath=following-sibling::span[1]");

test.beforeEach(async () => {
  await packedDay.reset();
});

test("the home postcode box opens the form on /book with the postcode filled in", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Check your postcode").fill("KT16 8AA");
  await page.locator('form[action="/book"]').first().getByRole("button", { name: "Check" }).click();

  await expect(page).toHaveURL(/\/book\?postcode=KT16(\+|%20)8AA/);
  await expect(form(page).getByLabel("Your postcode")).toHaveValue("KT16 8AA");
});

test("the regular round from a link opens the form with the plan and two bins filled in", async ({ page, errors }) => {
  await page.goto("/book?postcode=KT16%208AA&plan=monthly");

  await expect(page).toHaveTitle(/^Book a clean/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your bins and your clean day");
  // It opens on the bins, with the postcode, the plan and the counts filled in
  // from the link, so they can be checked before moving on.
  await expect(form(page)).toContainText("Step 1 of 3");
  await expect(form(page)).toContainText("Which bins do you have?");
  await expect(form(page).getByLabel("Your postcode")).toHaveValue("KT16 8AA");
  await expect(form(page).getByRole("radio", { checked: true })).toHaveAccessibleName(/Regular clean, every 4 weeks/);
  await expect(count(page, "General waste")).toHaveText("1");
  await expect(count(page, "Recycling")).toHaveText("1");
  await expect(count(page, "Garden waste")).toHaveText("0");
  await expect(count(page, "Food waste")).toHaveText("0");
  await expect(summary(page)).toContainText("Regular clean, every 4 weeks");
  await expect(summary(page)).toContainText("1 general waste, 1 recycling");
  await expect(summary(page)).toContainText("£10");
  expect(errors).toEqual([]);
});

test("the form offers both plans where the round runs", async ({ page }) => {
  await page.goto("/book?postcode=KT16%208AA");

  const step = form(page);
  await expect(step.getByLabel("Your postcode")).toHaveValue("KT16 8AA");
  const plans = step.getByRole("radiogroup", { name: "How often?" });
  await expect(plans.getByRole("radio")).toHaveCount(2);
  await expect(plans.getByText("Regular clean, every 4 weeks", { exact: true })).toBeVisible();
  await expect(plans.getByText("Just a one-off clean", { exact: true })).toBeVisible();
});

test("only the one-off is offered where the round doesn't run", async ({ page }) => {
  // GU14 is Rushmoor: covered for one-offs, not on the round. Asking for the
  // round in the link still gets the one-off only.
  await page.goto("/book?postcode=GU14%207AB&plan=monthly");

  const step = form(page);
  await expect(step.getByLabel("Your postcode")).toHaveValue("GU14 7AB");
  const plans = step.getByRole("radiogroup", { name: "How often?" });
  await expect(plans.getByRole("radio")).toHaveCount(1);
  await expect(plans.getByText("Just a one-off clean", { exact: true })).toBeVisible();
  await expect(plans.getByText("Regular clean, every 4 weeks", { exact: true })).toHaveCount(0);
});

test("a postcode we don't cover is told so on the first step, and goes no further", async ({ page }) => {
  await page.goto("/book?postcode=SW1A%201AA");

  const step = form(page);
  await expect(step.getByLabel("Your postcode")).toHaveValue("SW1A 1AA");
  await expect(step.getByText(/We don.t come to that postcode yet\. We go to Basingstoke/)).toBeVisible();
  await expect(step.getByRole("button", { name: "Continue" })).toBeDisabled();
});

test("someone outside can join the waitlist, with the postcode they typed", async ({ page }) => {
  await page.goto("/book?postcode=SW1A%201AA");
  await form(page).getByRole("link", { name: "Join our waitlist" }).click();

  await expect(page).toHaveURL(/\/book\/waitlist\?postcode=SW1A(\+|%20)1AA$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("We’re not in SW1A 1AA yet");
  await page.getByLabel("Your email").fill("sam@example.com");
  await page.getByRole("button", { name: "Notify me" }).click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("You’re on the list");
  const [sent] = (await packedDay.requests()).filter((r) => r.path === "/api/v1/enquiries");
  expect(sent.body).toMatchObject({ email: "sam@example.com", subject: "Waitlist · SW1A 1AA" });
});

test("the waitlist asks the postcode when the link didn't give one", async ({ page }) => {
  await page.goto("/book/waitlist");
  await expect(page.getByLabel("Your postcode")).toBeVisible();
});

test("someone not ready to book can email themselves the quote", async ({ page }) => {
  await page.goto("/book?postcode=KT16%208AA&plan=monthly");
  await expect(summary(page)).toContainText("£10");

  await page.getByRole("button", { name: "Not ready? Email me this quote" }).click();
  await page.getByLabel("Email me this quote").fill("sam@example.com");
  await page.getByRole("button", { name: "Send" }).click();

  await expect(page.getByText(/Sent to sam@example\.com/)).toBeVisible();
  const [sent] = (await packedDay.requests()).filter((r) => r.path === "/api/book/washing-wheelies/quote");
  expect(sent.body).toMatchObject({
    email: "sam@example.com",
    answers: { postcode: "KT16 8AA", plan: "monthly", bins: "general:1,recycling:1" },
  });
});

test("the form asks the postcode when no link gave one", async ({ page }) => {
  await page.goto("/book");
  await expect(form(page).getByLabel("Your postcode")).toHaveValue("");
});

test("the old /book/start goes to /book, keeping the postcode and plan", async ({ request }) => {
  const res = await request.get("/book/start?postcode=KT16%208AA&plan=monthly&x=1", { maxRedirects: 0 });
  expect(res.status()).toBe(307);
  expect(res.headers().location).toBe("/book?postcode=KT16+8AA&plan=monthly");
  const bare = await request.get("/book/start", { maxRedirects: 0 });
  expect(bare.headers().location).toBe("/book");
});

test("the old wizard's step paths land on /book, keeping the query", async ({ request }) => {
  for (const step of ["bins", "when", "details", "done", "resume", "expired"]) {
    const res = await request.get(`/book/${step}?postcode=KT16`, { maxRedirects: 0 });
    expect(res.status(), step).toBe(308);
    expect(res.headers().location, step).toBe("/book?postcode=KT16");
  }
});

test("a booking is sent to Packed Day and confirmed on screen", async ({ page }) => {
  await page.goto("/book?postcode=KT16%208AA&plan=monthly");
  const booking = form(page);

  await expect(booking).toContainText("Step 1 of 3");
  await booking.getByRole("button", { name: "Continue" }).click();
  await expect(booking).toContainText("Step 2 of 3");
  await booking.getByText("Tuesday", { exact: true }).click();
  await booking.getByRole("button", { name: "Continue" }).click();

  await expect(booking).toContainText("Step 3 of 3");
  // The postcode was answered on the first step, so the details don't ask
  // again, and the phone and address are required, not optional.
  await expect(booking.getByLabel("Postcode", { exact: true })).toHaveCount(0);
  for (const field of [/^(Phone|Mobile)$/, /^Address$/]) {
    await expect(booking.locator("label").filter({ hasText: field })).toHaveCount(1);
    await expect(booking.getByLabel(field)).toHaveAttribute("required", "");
  }
  await booking.getByLabel("Name").fill("Sam Smith");
  await booking.getByLabel("Email").fill("sam@example.com");
  await booking.getByLabel(/^(Phone|Mobile)$/).fill("07000 000000");
  await booking.getByLabel("Address").fill("1 High Street, Chertsey");
  await booking.getByRole("button", { name: "Request" }).click();

  await expect(booking).toContainText("Thanks, Sam.");
  const [sent] = (await packedDay.requests()).filter((r) => r.path === "/api/book/washing-wheelies");
  expect(sent.body).toMatchObject({
    q_postcode: "KT16 8AA",
    q_plan: "monthly",
    q_bins: "general:1,recycling:1",
    q_binday: "2",
    email: "sam@example.com",
  });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

  test("the form fits the screen", async ({ page, errors }) => {
    await page.goto("/book?postcode=KT16%208AA&plan=one-off");
    await expect(form(page)).toContainText("Step 1 of");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
});

test("the booking pages sit in the site's own header and footer, and are never indexed", async ({ page }) => {
  for (const path of ["/book?postcode=KT16%208AA", "/book/waitlist"]) {
    await page.goto(path);
    await expect(page.locator("header nav").getByRole("link", { name: "Contact" }), path).toBeAttached();
    await expect(page.locator('meta[name="robots"]'), path).toHaveAttribute("content", /noindex/);
    await expect(page.locator("footer"), path).toHaveCount(1);
  }
  await expect(page.getByRole("link", { name: "Cancel" })).toHaveCount(0);
});
