// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { formData, redirect, redirectTarget, silenceConsole } from "@/tests/action-mocks";

const m = vi.hoisted(() => ({
  sendCommercialEnquiry: vi.fn(),
  submitEnquiry: vi.fn(),
  track: vi.fn(),
}));

vi.mock("next/navigation", () => ({ redirect }));
vi.mock("@vercel/analytics/server", () => ({ track: m.track }));
vi.mock("@/lib/email", () => ({ sendCommercialEnquiry: m.sendCommercialEnquiry }));
vi.mock("@/lib/packed-day", () => ({ makeRef: () => "COM-TEST01", submitEnquiry: m.submitEnquiry }));

import { submitEnquiry } from "./actions";

const valid = {
  businessName: "Acme Bins Ltd",
  contactName: "Ada",
  email: "ada@acme.example",
  phone: "01234 567890",
  address: "Unit 1, Trading Estate",
  binSummary: "6 x 1100L",
  frequency: "Monthly",
  notes: "",
};

beforeEach(() => {
  Object.values(m).forEach((fn) => fn.mockReset());
  m.submitEnquiry.mockResolvedValue({ ok: true });
  m.sendCommercialEnquiry.mockResolvedValue(undefined);
  silenceConsole();
});

describe("commercial submitEnquiry", () => {
  it("requires every field except notes", async () => {
    const state = await submitEnquiry({}, formData({}));
    expect(Object.keys(state.fieldErrors ?? {}).sort()).toEqual([
      "address",
      "binSummary",
      "businessName",
      "contactName",
      "email",
      "frequency",
      "phone",
    ]);
    expect(m.submitEnquiry).not.toHaveBeenCalled();
  });

  it("carries the business details to Packed Day as timeline fields", async () => {
    const url = await redirectTarget(() => submitEnquiry({}, formData(valid)));

    expect(m.submitEnquiry).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Ada",
        subject: "Commercial enquiry · Acme Bins Ltd",
        message: "Commercial enquiry from Acme Bins Ltd.",
        fields: expect.objectContaining({ Reference: "COM-TEST01", Business: "Acme Bins Ltd", Frequency: "Monthly" }),
      }),
    );
    expect(url.pathname).toBe("/commercial/sent");
    expect(url.searchParams.get("ref")).toBe("COM-TEST01");
  });

  it("uses the notes as the message when given", async () => {
    await redirectTarget(() => submitEnquiry({}, formData({ ...valid, notes: "Weekly please" })));
    expect(m.submitEnquiry).toHaveBeenCalledWith(expect.objectContaining({ message: "Weekly please" }));
  });

  it("falls back to emailing the owner when Packed Day refuses", async () => {
    m.submitEnquiry.mockResolvedValue({ ok: false, error: "http-500" });
    await redirectTarget(() => submitEnquiry({}, formData(valid)));
    expect(m.sendCommercialEnquiry).toHaveBeenCalledWith(expect.objectContaining({ ref: "COM-TEST01" }), true);
  });

  it("errors only when both channels fail", async () => {
    m.submitEnquiry.mockResolvedValue({ ok: false, error: "http-500" });
    m.sendCommercialEnquiry.mockRejectedValue(new Error("down"));
    expect(await submitEnquiry({}, formData(valid))).toEqual({ error: "send-failed" });
  });
});
