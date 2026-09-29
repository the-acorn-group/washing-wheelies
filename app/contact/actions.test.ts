// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { formData, redirect, redirectTarget, silenceConsole } from "@/tests/action-mocks";

const m = vi.hoisted(() => ({
  sendContactMessage: vi.fn(),
  submitEnquiry: vi.fn(),
  track: vi.fn(),
}));

vi.mock("next/navigation", () => ({ redirect }));
vi.mock("@vercel/analytics/server", () => ({ track: m.track }));
vi.mock("@/lib/email", () => ({ sendContactMessage: m.sendContactMessage }));
vi.mock("@/lib/packed-day", () => ({ makeRef: () => "MSG-TEST01", submitEnquiry: m.submitEnquiry }));

import { submitContact } from "./actions";

const valid = {
  name: "Ada",
  email: "ada@example.com",
  phone: "",
  subject: "General enquiry",
  message: "Hello there",
};

beforeEach(() => {
  Object.values(m).forEach((fn) => fn.mockReset());
  m.submitEnquiry.mockResolvedValue({ ok: true });
  m.sendContactMessage.mockResolvedValue(undefined);
  silenceConsole();
});

describe("submitContact", () => {
  it("returns field errors and sends nothing for an empty form", async () => {
    const state = await submitContact({}, formData({}));
    expect(Object.keys(state.fieldErrors ?? {}).sort()).toEqual(["email", "message", "name", "subject"]);
    expect(m.submitEnquiry).not.toHaveBeenCalled();
    expect(m.sendContactMessage).not.toHaveBeenCalled();
  });

  it("rejects a malformed email", async () => {
    const state = await submitContact({}, formData({ ...valid, email: "not-an-email" }));
    expect(state.fieldErrors?.email?.[0]).toMatch(/email address/);
  });

  it("posts the enquiry to Packed Day and redirects to the confirmation page", async () => {
    const url = await redirectTarget(() => submitContact({}, formData(valid)));

    expect(m.submitEnquiry).toHaveBeenCalledWith(
      expect.objectContaining({ email: "ada@example.com", subject: "General enquiry", fields: { Reference: "MSG-TEST01" } }),
    );
    expect(url.pathname).toBe("/contact/sent");
    expect(url.searchParams.get("ref")).toBe("MSG-TEST01");
    expect(url.searchParams.get("name")).toBe("Ada");
    expect(m.track).toHaveBeenCalledWith("Contact Sent", { subject: "General enquiry" });
  });

  it("tells the email helper whether Packed Day missed it, so the owner gets alerted", async () => {
    m.submitEnquiry.mockResolvedValue({ ok: false, error: "unreachable" });
    await redirectTarget(() => submitContact({}, formData(valid)));
    expect(m.sendContactMessage).toHaveBeenCalledWith(expect.objectContaining({ ref: "MSG-TEST01" }), true);
  });

  it("still succeeds when only the acknowledgement email fails", async () => {
    m.sendContactMessage.mockRejectedValue(new Error("resend down"));
    const url = await redirectTarget(() => submitContact({}, formData(valid)));
    expect(url.pathname).toBe("/contact/sent");
  });

  it("reports failure when neither Packed Day nor email took the message", async () => {
    m.submitEnquiry.mockResolvedValue({ ok: false, error: "unreachable" });
    m.sendContactMessage.mockRejectedValue(new Error("resend down"));
    expect(await submitContact({}, formData(valid))).toEqual({ error: "send-failed" });
    expect(m.track).not.toHaveBeenCalled();
  });
});
