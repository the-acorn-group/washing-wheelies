// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { formData, redirect, redirectTarget, silenceConsole } from "@/tests/action-mocks";

const m = vi.hoisted(() => ({
  track: vi.fn(),
  sendWaitlistEmail: vi.fn(),
  submitEnquiry: vi.fn(),
}));

vi.mock("next/navigation", () => ({ redirect }));
vi.mock("@vercel/analytics/server", () => ({ track: m.track }));
vi.mock("@/lib/email", () => ({ sendWaitlistEmail: m.sendWaitlistEmail }));
vi.mock("@/lib/packed-day", () => ({ submitEnquiry: m.submitEnquiry }));

import { joinWaitlist } from "./actions";

beforeEach(() => {
  Object.values(m).forEach((fn) => fn.mockReset());
  m.submitEnquiry.mockResolvedValue({ ok: true });
  silenceConsole();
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
