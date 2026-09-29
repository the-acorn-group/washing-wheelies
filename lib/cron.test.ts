// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  probeBinDayAdapters: vi.fn(),
  listAbandonedDrafts: vi.fn(),
  markDraftReminded: vi.fn(),
  pruneExpiredDrafts: vi.fn(),
  resumeUrl: vi.fn((token: string) => `https://site.test/book/resume?t=${token}`),
  sendBinDayAlert: vi.fn(),
  sendResumeLink: vi.fn(),
}));

vi.mock("./bin-day", () => ({ probeBinDayAdapters: m.probeBinDayAdapters }));
vi.mock("./booking-session", () => ({
  listAbandonedDrafts: m.listAbandonedDrafts,
  markDraftReminded: m.markDraftReminded,
  pruneExpiredDrafts: m.pruneExpiredDrafts,
  resumeUrl: m.resumeUrl,
}));
vi.mock("./email", () => ({ sendBinDayAlert: m.sendBinDayAlert, sendResumeLink: m.sendResumeLink }));

import { runAbandonedBookingReminders, runBinDayHealthCheck } from "./cron";

beforeEach(() => {
  Object.values(m).forEach((fn) => fn.mockReset());
  m.resumeUrl.mockImplementation((token: string) => `https://site.test/book/resume?t=${token}`);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("runAbandonedBookingReminders", () => {
  it("emails each abandoned draft once and marks it reminded", async () => {
    m.listAbandonedDrafts.mockResolvedValue([
      { token: "t1", email: "a@example.com", postcode: "KT16 8AA" },
      { token: "t2", email: "b@example.com", postcode: "TW16 5AA" },
    ]);

    expect(await runAbandonedBookingReminders()).toEqual({ candidates: 2, sent: 2 });
    expect(m.sendResumeLink).toHaveBeenCalledWith({
      to: "a@example.com",
      url: "https://site.test/book/resume?t=t1",
      postcode: "KT16 8AA",
    });
    expect(m.markDraftReminded).toHaveBeenCalledTimes(2);
  });

  it("keeps going, and does not mark as reminded, when one send fails", async () => {
    m.listAbandonedDrafts.mockResolvedValue([
      { token: "t1", email: "a@example.com", postcode: "" },
      { token: "t2", email: "b@example.com", postcode: "" },
    ]);
    m.sendResumeLink.mockRejectedValueOnce(new Error("resend down")).mockResolvedValue(undefined);

    expect(await runAbandonedBookingReminders()).toEqual({ candidates: 2, sent: 1 });
    expect(m.markDraftReminded).toHaveBeenCalledTimes(1);
    expect(m.markDraftReminded).toHaveBeenCalledWith("t2");
  });
});

describe("runBinDayHealthCheck", () => {
  it("is ok and sends no alert when every adapter works", async () => {
    m.probeBinDayAdapters.mockResolvedValue([{ district: "Woking", ok: true }]);
    m.pruneExpiredDrafts.mockResolvedValue(3);

    const result = await runBinDayHealthCheck();
    expect(result).toMatchObject({ ok: true, prunedDrafts: 3 });
    expect(m.sendBinDayAlert).not.toHaveBeenCalled();
  });

  it("alerts with only the broken adapters, and still prunes", async () => {
    const broken = { district: "Runnymede", ok: false };
    m.probeBinDayAdapters.mockResolvedValue([{ district: "Woking", ok: true }, broken]);
    m.pruneExpiredDrafts.mockResolvedValue(0);

    const result = await runBinDayHealthCheck();
    expect(result.ok).toBe(false);
    expect(m.sendBinDayAlert).toHaveBeenCalledWith([broken]);
    expect(m.pruneExpiredDrafts).toHaveBeenCalled();
  });
});
