// @vitest-environment node
import { describe, expect, it } from "vitest";
import { allTowns, chargeableBins, findTownBySlug, priceForBins } from "./site";

describe("chargeableBins", () => {
  const counts = { general: 1, recycling: 1, garden: 1, food: 1 };

  it("washes the food caddy free on the regular round", () => {
    expect(chargeableBins("monthly", counts)).toBe(3);
  });

  it("charges for the food caddy on one-offs", () => {
    expect(chargeableBins("one-off", counts)).toBe(4);
  });
});

describe("priceForBins", () => {
  it("is free for no bins", () => {
    expect(priceForBins("monthly", 0)).toBe(0);
    expect(priceForBins("one-off", -1)).toBe(0);
  });

  it("charges 5 pounds per bin on the regular round", () => {
    expect(priceForBins("monthly", 2)).toBe(10);
    expect(priceForBins("monthly", 4)).toBe(20);
  });

  it("follows the tier list for one-offs", () => {
    expect([1, 2, 3, 4].map((n) => priceForBins("one-off", n))).toEqual([10, 15, 25, 30]);
  });

  it("adds 5 pounds per bin beyond the top one-off tier", () => {
    expect(priceForBins("one-off", 6)).toBe(40);
  });
});

describe("towns", () => {
  it("slugifies multi-word towns and finds them by slug", () => {
    expect(findTownBySlug("new-haw")).toMatchObject({ name: "New Haw", county: "Surrey", monthly: true });
  });

  it("flags towns outside the monthly districts", () => {
    expect(findTownBySlug("winchester")?.monthly).toBe(false);
  });

  it("returns undefined for a retired town", () => {
    expect(findTownBySlug("reading")).toBeUndefined();
  });

  it("gives every town a unique slug and a postcode area", () => {
    const slugs = allTowns.map((t) => t.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(allTowns.every((t) => t.postcode)).toBe(true);
  });
});
