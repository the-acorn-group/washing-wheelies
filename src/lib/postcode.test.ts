// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { checkCoverage, normalisePostcode } from "./postcode";

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

function lookup(postcode: string, admin_district: string | null, region: string | null = "South East") {
  return new Response(JSON.stringify({ result: { postcode, admin_district, region } }), { status: 200 });
}

describe("normalisePostcode", () => {
  it("uppercases and collapses whitespace", () => {
    expect(normalisePostcode("  kt16   8aa ")).toBe("KT16 8AA");
  });
});

describe("checkCoverage", () => {
  it("returns null for blank input without calling the API", async () => {
    expect(await checkCoverage("   ")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("marks a monthly-round district as covered and monthly", async () => {
    fetchMock.mockResolvedValue(lookup("KT16 8AA", "Runnymede"));
    const result = await checkCoverage("kt16 8aa");
    expect(result).toMatchObject({ kind: "covered", district: "Runnymede", monthly: true });
    expect(result && "councilUrl" in result && result.councilUrl).toContain("runnymede.gov.uk");
  });

  it("marks a one-off-only district as covered but not monthly", async () => {
    fetchMock.mockResolvedValue(lookup("SO23 8UJ", "Winchester"));
    expect(await checkCoverage("SO23 8UJ")).toMatchObject({ kind: "covered", monthly: false });
  });

  it("marks an unlisted district as uncovered", async () => {
    fetchMock.mockResolvedValue(lookup("M1 1AE", "Manchester", "North West"));
    expect(await checkCoverage("M1 1AE")).toMatchObject({ kind: "uncovered", monthly: false, councilUrl: null });
  });

  it("treats a 404 as an invalid postcode", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 404 }));
    expect(await checkCoverage("zz9  9zz")).toEqual({ kind: "invalid", postcode: "ZZ9 9ZZ" });
  });

  it("URL-encodes the postcode it looks up", async () => {
    fetchMock.mockResolvedValue(lookup("KT16 8AA", "Runnymede"));
    await checkCoverage("KT16 8AA");
    expect(fetchMock.mock.calls[0][0]).toBe("https://api.postcodes.io/postcodes/KT16%208AA");
  });

  describe("when postcodes.io is unavailable", () => {
    it("falls back to the prefix check on a network error", async () => {
      fetchMock.mockRejectedValue(new Error("offline"));
      expect(await checkCoverage("kt16 8aa")).toMatchObject({ kind: "covered", postcode: "KT16 8AA", monthly: true });
      expect(await checkCoverage("M1 1AE")).toMatchObject({ kind: "uncovered", monthly: false });
    });

    it("falls back on a server error", async () => {
      fetchMock.mockResolvedValue(new Response("boom", { status: 502 }));
      expect(await checkCoverage("GU21 6AA")).toMatchObject({ kind: "covered", monthly: true });
    });

    it("only offers the monthly round on Woking-area GU outward codes", async () => {
      fetchMock.mockRejectedValue(new Error("offline"));
      expect(await checkCoverage("GU1 1AA")).toMatchObject({ kind: "covered", monthly: false });
      expect(await checkCoverage("GU24 0AA")).toMatchObject({ kind: "covered", monthly: true });
    });
  });
});
