import { afterEach, describe, expect, it, vi } from "vitest";
import { checkCoverage, normalisePostcode } from "@/lib/postcode";

describe("normalisePostcode", () => {
  it("normalises casing and spaces", () => {
    expect(normalisePostcode(" rg4   7aa ")).toBe("RG4 7AA");
  });
});

describe("checkCoverage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns null for empty values", async () => {
    expect(await checkCoverage("   ")).toBeNull();
  });

  it("returns invalid when API returns 404", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(new Response("", { status: 404 }));

    const result = await checkCoverage("RG4 7AA");
    expect(result).toEqual({ kind: "invalid", postcode: "RG4 7AA" });
  });

  it("falls back to prefix coverage if API is unreachable", async () => {
    vi.spyOn(global, "fetch").mockRejectedValue(new Error("network"));

    const result = await checkCoverage("GU1 1AA");
    expect(result?.kind).toBe("covered");
    expect(result?.postcode).toBe("GU1 1AA");
  });

  it("returns covered when district is in council map", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          result: {
            postcode: "RG4 7AA",
            admin_district: "Reading",
            region: "South East",
          },
        }),
        { status: 200 },
      ),
    );

    const result = await checkCoverage("RG4 7AA");
    expect(result?.kind).toBe("covered");
    expect(result?.district).toBe("Reading");
    expect(result?.councilUrl).toContain("reading.gov.uk");
  });

  it("returns uncovered when district is not mapped", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          result: {
            postcode: "SW1A 1AA",
            admin_district: "Westminster",
            region: "London",
          },
        }),
        { status: 200 },
      ),
    );

    const result = await checkCoverage("SW1A 1AA");
    expect(result?.kind).toBe("uncovered");
    expect(result?.councilUrl).toBeNull();
  });
});
