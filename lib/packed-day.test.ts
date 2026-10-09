// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const fetchMock = vi.fn();

// The module reads its env at import time, so load a fresh copy per test.
async function load(env: Record<string, string | undefined> = { PACKED_DAY_API_KEY: "pdk_test" }) {
  vi.resetModules();
  vi.stubEnv("PACKED_DAY_API_URL", "https://pd.test/api/v1/");
  vi.stubEnv("PACKED_DAY_API_KEY", env.PACKED_DAY_API_KEY ?? "");
  return import("./packed-day");
}

const enquiry = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  phone: "07000 000000",
  subject: "Hello",
  message: "Do you cover KT16?",
  fields: { Postcode: "KT16 8AA" },
};

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("makeRef", () => {
  it("prefixes and upper-cases a short code", async () => {
    const { makeRef } = await load();
    expect(makeRef("COM")).toMatch(/^COM-[A-Z0-9]{1,6}$/);
    expect(makeRef("MSG").startsWith("MSG-")).toBe(true);
  });
});

describe("submitEnquiry", () => {
  it("drops empty fields and defaults the phone", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    const { submitEnquiry } = await load();

    await submitEnquiry({
      name: "Ada",
      email: "ada@example.com",
      subject: "Hi",
      message: "Hello",
      fields: { Reference: "MSG-1", Postcode: "" },
    });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://pd.test/api/v1/enquiries");
    expect(JSON.parse(init.body)).toMatchObject({ phone: "", fields: { Reference: "MSG-1" } });
    expect(JSON.parse(init.body).fields).not.toHaveProperty("Postcode");
  });

  it("posts with the bearer key", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    const { submitEnquiry } = await load();

    expect(await submitEnquiry(enquiry)).toEqual({ ok: true });

    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe("POST");
    expect(init.headers.authorization).toBe("Bearer pdk_test");
    expect(JSON.parse(init.body)).toMatchObject({ name: "Ada Lovelace", subject: "Hello", fields: { Postcode: "KT16 8AA" } });
  });

  it("reports the API's error code when it refuses", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ ok: false, error: "invalid" }), { status: 422 }));
    const { submitEnquiry } = await load();
    expect(await submitEnquiry(enquiry)).toEqual({ ok: false, error: "invalid" });
  });

  it("falls back to the HTTP status when the body isn't JSON", async () => {
    fetchMock.mockResolvedValue(new Response("<html>", { status: 502 }));
    const { submitEnquiry } = await load();
    expect(await submitEnquiry(enquiry)).toEqual({ ok: false, error: "http-502" });
  });

  it("resolves (never throws) when the network fails", async () => {
    fetchMock.mockRejectedValue(new Error("down"));
    const { submitEnquiry } = await load();
    expect(await submitEnquiry(enquiry)).toEqual({ ok: false, error: "unreachable" });
  });

  it("does not call out without an API key", async () => {
    const { submitEnquiry } = await load({ PACKED_DAY_API_KEY: "" });
    expect(await submitEnquiry(enquiry)).toEqual({ ok: false, error: "not-configured" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
