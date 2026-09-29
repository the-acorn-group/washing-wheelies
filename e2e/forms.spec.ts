import type { Page } from "@playwright/test";
import { expect, packedDay, test } from "./fixtures";

/** Bypass the browser's own `required` checks so the server-side errors render. */
async function submitWithoutNativeValidation(page: Page, buttonName: RegExp) {
  await page.locator("form").first().evaluate((form: HTMLFormElement) => (form.noValidate = true));
  await page.getByRole("button", { name: buttonName }).click();
}

test.beforeEach(async () => {
  await packedDay.reset();
});

test.describe("contact form", () => {
  test("browser blocks an empty submit and focuses the first required field", async ({ page }) => {
    await page.goto("/contact");
    await page.getByRole("button", { name: /Send message/ }).click();
    await expect(page).toHaveURL(/\/contact$/);
    await expect(page.getByLabel("Your name")).toBeFocused();
    expect(await packedDay.requests()).toHaveLength(0);
  });

  test("server-side validation shows field errors and sends nothing", async ({ page }) => {
    await page.goto("/contact");
    await page.getByLabel("Email").fill("not-an-email");
    await submitWithoutNativeValidation(page, /Send message/);

    await expect(page.getByText("Please tell us your name.")).toBeVisible();
    await expect(page.getByText("That doesn't look like an email address.")).toBeVisible();
    await expect(page.getByText("Please write a message.")).toBeVisible();
    // name, email, subject and message each show an error under their field.
    await expect(page.locator("form p.text-red-700")).toHaveCount(4);
    await expect(page.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
    expect(await packedDay.requests()).toHaveLength(0);
  });

  test("a valid message reaches Packed Day and lands on the confirmation page", async ({ page, errors }) => {
    await page.goto("/contact");
    await page.getByLabel("Your name").fill("Ada Lovelace");
    await page.getByLabel("Email").fill("ada@example.com");
    await page.getByLabel(/Phone/).fill("07000 000000");
    await page.getByLabel(/What's it about/).selectOption("Booking question");
    await page.getByLabel("Message").fill("Do you cover my street?");
    await page.getByRole("button", { name: /Send message/ }).click();

    await expect(page).toHaveURL(/\/contact\/sent\?/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Thanks, Ada Lovelace.");
    await expect(page.getByText(/MSG-[A-Z0-9]+/)).toBeVisible();

    const [req] = await packedDay.requests();
    expect(req.path).toBe("/api/v1/enquiries");
    expect(req.auth).toBe("Bearer pdk_e2e_dummy");
    expect(req.body).toMatchObject({
      name: "Ada Lovelace",
      email: "ada@example.com",
      subject: "Booking question",
      message: "Do you cover my street?",
    });
    expect(errors).toEqual([]);
  });

  test("still confirms when Packed Day is down (the owner is emailed instead)", async ({ page }) => {
    await packedDay.reset({ fail: true });
    await page.goto("/contact");
    await page.getByLabel("Your name").fill("Grace");
    await page.getByLabel("Email").fill("grace@example.com");
    await page.getByLabel(/What's it about/).selectOption("General enquiry");
    await page.getByLabel("Message").fill("Hello");
    await page.getByRole("button", { name: /Send message/ }).click();

    await expect(page).toHaveURL(/\/contact\/sent\?/);
    expect(await packedDay.requests()).toHaveLength(1);
  });
});

test.describe("commercial enquiry form", () => {
  test("server-side validation lists every missing field", async ({ page }) => {
    await page.goto("/commercial");
    await submitWithoutNativeValidation(page, /Send enquiry/);

    await expect(page.getByText("Please tell us your business name.")).toBeVisible();
    await expect(page.getByText("Please give us a phone number.")).toBeVisible();
    await expect(page.locator("form p.text-red-700")).toHaveCount(7);
    expect(await packedDay.requests()).toHaveLength(0);
  });

  test("a valid enquiry reaches Packed Day with its business details", async ({ page }) => {
    await page.goto("/commercial");
    await page.getByLabel("Business name").fill("The Crown Inn");
    await page.getByLabel("Contact name").fill("Ada");
    await page.getByLabel("Email").fill("ada@crown.example");
    await page.locator("#phone").fill("01234 567890");
    await page.locator("#address").fill("1 High Street, Woking");
    await page.locator("#binSummary").fill("4 x 1100L");
    await page.locator("#frequency").selectOption({ index: 1 });
    await page.getByRole("button", { name: /Send enquiry/ }).click();

    await expect(page).toHaveURL(/\/commercial\/sent\?/);
    const [req] = await packedDay.requests();
    expect(req.path).toBe("/api/v1/enquiries");
    expect(req.body).toMatchObject({
      subject: "Commercial enquiry · The Crown Inn",
      fields: expect.objectContaining({ Business: "The Crown Inn", "Site address": "1 High Street, Woking" }),
    });
  });
});
