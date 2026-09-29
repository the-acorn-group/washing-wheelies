// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { bookingDayFor, formatCleanDate, lastBookableDay, resolveCollectionDay } from "./booking-day";

// Wednesday 2026-07-15, midday UTC (1pm in London).
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-07-15T12:00:00Z"));
});
afterEach(() => vi.useRealTimers());

describe("formatCleanDate", () => {
  it("formats a future date for display", () => {
    expect(formatCleanDate("2026-08-04")).toMatch(/^Tue,? 4 Aug 2026$/);
  });

  it("accepts today but not yesterday", () => {
    expect(formatCleanDate("2026-07-15")).not.toBe("");
    expect(formatCleanDate("2026-07-14")).toBe("");
  });

  it("rejects garbage", () => {
    expect(formatCleanDate("tomorrow")).toBe("");
    expect(formatCleanDate("2026-13-45")).toBe("");
    expect(formatCleanDate("")).toBe("");
  });
});

describe("resolveCollectionDay", () => {
  it("uses the chosen date on a one-off", () => {
    expect(resolveCollectionDay("one-off", "date", "", "2026-08-04")).toMatch(/^Tue,? 4 Aug 2026$/);
  });

  it("uses the bin day, flagged as such, on a one-off", () => {
    expect(resolveCollectionDay("one-off", "bin-day", "Thursday", "")).toBe("Thursday (bin day)");
  });

  it("uses the bare weekday on the regular round", () => {
    expect(resolveCollectionDay("monthly", "bin-day", "Thursday", "")).toBe("Thursday");
  });

  it("ignores a chosen date on the regular round", () => {
    expect(resolveCollectionDay("monthly", "date", "Friday", "2026-08-04")).toBe("Friday");
  });

  it("degrades to empty for an unknown weekday", () => {
    expect(resolveCollectionDay("monthly", "bin-day", "Sunday", "")).toBe("");
  });
});

describe("bookingDayFor", () => {
  it("picks the next occurrence of the bin day after today", () => {
    // Wed 15 Jul: next Thursday is the 16th, next Wednesday is the 22nd.
    expect(bookingDayFor("monthly", "bin-day", "Thursday", "")).toBe("2026-07-16");
    expect(bookingDayFor("monthly", "bin-day", "Wednesday", "")).toBe("2026-07-22");
  });

  it("returns empty for an invalid bin day", () => {
    expect(bookingDayFor("monthly", "bin-day", "", "")).toBe("");
  });

  it("uses a chosen date as it is", () => {
    expect(bookingDayFor("one-off", "date", "", "2026-08-04")).toBe("2026-08-04");
  });

  it("moves today to tomorrow", () => {
    expect(bookingDayFor("one-off", "date", "", "2026-07-15")).toBe("2026-07-16");
  });

  it("rejects a date beyond the 60-day window", () => {
    expect(lastBookableDay()).toBe("2026-09-13");
    expect(bookingDayFor("one-off", "date", "", "2026-09-13")).toBe("2026-09-13");
    expect(bookingDayFor("one-off", "date", "", "2026-09-14")).toBe("");
  });

  it("rejects a past or malformed date", () => {
    expect(bookingDayFor("one-off", "date", "", "2026-07-01")).toBe("");
    expect(bookingDayFor("one-off", "date", "", "soon")).toBe("");
  });
});
