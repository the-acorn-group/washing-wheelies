// @vitest-environment node
import { describe, expect, it } from "vitest";
import { binsSummary, clampInt, summaryNote } from "./booking-state";

describe("clampInt", () => {
  it.each([
    ["3", 3],
    ["9", 4],
    ["-2", 0],
    ["abc", 0],
    ["", 0],
    [null, 0],
    [undefined, 0],
  ])("clampInt(%j) = %d", (input, expected) => {
    expect(clampInt(input)).toBe(expected);
  });

  it("respects a custom max", () => {
    expect(clampInt("10", 12)).toBe(10);
    expect(clampInt("20", 12)).toBe(12);
  });
});

describe("binsSummary", () => {
  it("lists only the bins present", () => {
    expect(binsSummary({ general: 2, recycling: 0, garden: 1, food: 0 })).toBe("2 general, 1 garden");
  });

  it("falls back when there are none", () => {
    expect(binsSummary({ general: 0, recycling: 0, garden: 0, food: 0 })).toBe("your bins");
  });
});

describe("summaryNote", () => {
  const none = { general: 0, recycling: 0, garden: 0, food: 0 };

  it("explains the two-bin minimum on the regular round", () => {
    expect(summaryNote("monthly", { ...none, general: 1, food: 1 })).toMatch(/starts at 2 bins/);
  });

  it("mentions the free food caddy once the minimum is met", () => {
    expect(summaryNote("monthly", { ...none, general: 2, food: 1 })).toMatch(/Food caddy wash included free/);
  });

  it("has nothing to say for a plain regular round", () => {
    expect(summaryNote("monthly", { ...none, general: 2 })).toBeNull();
  });

  it("notes one-offs only when there are bins", () => {
    expect(summaryNote("one-off", none)).toBeNull();
    expect(summaryNote("one-off", { ...none, general: 1 })).toMatch(/same visit/);
  });
});
