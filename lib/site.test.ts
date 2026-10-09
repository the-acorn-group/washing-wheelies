// @vitest-environment node
import { describe, expect, it } from "vitest";
import { allTowns, findTownBySlug } from "./site";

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
