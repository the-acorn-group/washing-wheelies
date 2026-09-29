// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { formData, redirect, redirectTarget, silenceConsole } from "@/tests/action-mocks";

const m = vi.hoisted(() => ({
  track: vi.fn(),
  sendWaitlistEmail: vi.fn(),
  submitEnquiry: vi.fn(),
  createDraft: vi.fn(),
  isStaleDraft: vi.fn(),
  writeDraft: vi.fn(),
  readDraft: vi.fn(),
}));

vi.mock("next/navigation", () => ({ redirect }));
vi.mock("@vercel/analytics/server", () => ({ track: m.track }));
vi.mock("@/lib/email", () => ({
  sendBookingEmails: vi.fn(),
  sendQuoteEmail: vi.fn(),
  sendWaitlistEmail: m.sendWaitlistEmail,
}));
vi.mock("@/lib/packed-day", () => ({
  makeRef: () => "WW-TEST01",
  submitBooking: vi.fn(),
  submitEnquiry: m.submitEnquiry,
}));
vi.mock("@/lib/booking-session", () => ({
  createDraft: m.createDraft,
  isStaleDraft: m.isStaleDraft,
  writeDraft: m.writeDraft,
  readDraft: m.readDraft,
  resumeUrl: (t: string) => `https://site.test/book/resume?t=${t}`,
}));
vi.mock("@/lib/postcode", () => ({ checkCoverage: vi.fn() }));

import { joinWaitlist, saveBins, saveWhen, startBooking, submitBooking } from "./actions";

beforeEach(() => {
  Object.values(m).forEach((fn) => fn.mockReset());
  m.isStaleDraft.mockResolvedValue(false);
  m.submitEnquiry.mockResolvedValue({ ok: true });
  silenceConsole();
});

describe("startBooking", () => {
  it("creates a draft and moves to the bins step", async () => {
    m.createDraft.mockResolvedValue({ token: "t" });
    const url = await redirectTarget(() => startBooking(formData({ postcode: " KT16 8AA ", plan: "one-off" })));
    expect(m.createDraft).toHaveBeenCalledWith({ postcode: "KT16 8AA", plan: "one-off" });
    expect(url.pathname + url.search).toBe("/book/bins?started=1");
  });

  it("defaults to the monthly plan and copes with a dropped draft", async () => {
    m.createDraft.mockResolvedValue(null);
    const url = await redirectTarget(() => startBooking(formData({ postcode: "KT16 8AA", plan: "bogus" })));
    expect(m.createDraft).toHaveBeenCalledWith({ postcode: "KT16 8AA", plan: "monthly" });
    expect(url.pathname + url.search).toBe("/book/bins");
  });
});

describe("joinWaitlist", () => {
  it("validates the email", async () => {
    const state = await joinWaitlist({}, formData({ email: "nope" }));
    expect(state.fieldErrors?.email).toBeDefined();
    expect(m.submitEnquiry).not.toHaveBeenCalled();
  });

  it("records the signup as an enquiry and redirects", async () => {
    const url = await redirectTarget(() => joinWaitlist({}, formData({ email: "a@example.com", postcode: "M1 1AE" })));
    expect(m.submitEnquiry).toHaveBeenCalledWith(
      expect.objectContaining({ subject: "Waitlist · M1 1AE", fields: { Postcode: "M1 1AE", Source: "Waitlist" } }),
    );
    expect(m.sendWaitlistEmail).not.toHaveBeenCalled();
    expect(url.pathname).toBe("/book/waitlist");
    expect(url.searchParams.get("email")).toBe("a@example.com");
  });

  it("emails the owner instead when Packed Day doesn't take it", async () => {
    m.submitEnquiry.mockResolvedValue({ ok: false, error: "unreachable" });
    await redirectTarget(() => joinWaitlist({}, formData({ email: "a@example.com" })));
    expect(m.sendWaitlistEmail).toHaveBeenCalledWith("a@example.com", "");
  });
});

describe("saveBins", () => {
  it("clamps counts into 0..4 before saving", async () => {
    await redirectTarget(() =>
      saveBins(formData({ draftToken: "t", general: "9", recycling: "-1", garden: "x", food: "2" })),
    );
    expect(m.writeDraft).toHaveBeenCalledWith({ general: 4, recycling: 0, garden: 0, food: 2 });
  });

  it("refuses a stale form rather than merging two bookings", async () => {
    m.isStaleDraft.mockResolvedValue(true);
    const url = await redirectTarget(() => saveBins(formData({ draftToken: "old", general: "1" })));
    expect(url.pathname + url.search).toBe("/book?conflict=1");
    expect(m.writeDraft).not.toHaveBeenCalled();
  });
});

describe("saveWhen", () => {
  it("stays on the step when only the mode was chosen", async () => {
    m.writeDraft.mockResolvedValue({ state: { binDay: "", cleanDate: "" } });
    const url = await redirectTarget(() => saveWhen(formData({ draftToken: "t", when: "date" })));
    expect(url.pathname).toBe("/book/when");
  });

  it("moves on once a day is picked", async () => {
    m.writeDraft.mockResolvedValue({ state: { binDay: "Thursday", cleanDate: "" } });
    const url = await redirectTarget(() => saveWhen(formData({ draftToken: "t", when: "bin-day", binDay: "Thursday" })));
    expect(url.pathname).toBe("/book/details");
  });
});

describe("submitBooking", () => {
  it("returns field errors for missing details without touching the draft", async () => {
    const state = await submitBooking({}, formData({ email: "bad" }));
    expect(Object.keys(state.fieldErrors ?? {}).sort()).toEqual(["address", "email", "firstName", "lastName", "phone"]);
    expect(m.readDraft).not.toHaveBeenCalled();
  });

  it("sends people with no draft back to the start", async () => {
    m.readDraft.mockResolvedValue(null);
    const url = await redirectTarget(() =>
      submitBooking(
        {},
        formData({ draftToken: "t", firstName: "A", lastName: "L", email: "a@example.com", phone: "1", address: "x" }),
      ),
    );
    expect(url.pathname).toBe("/book");
  });
});
