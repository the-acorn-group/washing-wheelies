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

const booking = {
  ref: "WW-ABC123",
  day: "2026-08-04",
  name: "Ada Lovelace",
  email: "ada@example.com",
  phone: "07000 000000",
  address: "1 High St",
  postcode: "KT16 8AA",
  service: "2 general",
  plan: "monthly" as const,
  totalPerClean: 10,
  notes: "Side gate",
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
    expect(makeRef("WW")).toMatch(/^WW-[A-Z0-9]{1,6}$/);
    expect(makeRef("MSG").startsWith("MSG-")).toBe(true);
  });
});

describe("submitBooking", () => {
  it("posts to the bookings endpoint with the bearer key and mapped body", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    const { submitBooking } = await load();

    expect(await submitBooking(booking)).toEqual({ ok: true });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://pd.test/api/v1/bookings");
    expect(init.method).toBe("POST");
    expect(init.headers.authorization).toBe("Bearer pdk_test");
    expect(JSON.parse(init.body)).toMatchObject({
      day: "2026-08-04",
      name: "Ada Lovelace",
      plan: "recurring",
      value: 10,
      notes: "Side gate\n\nRef WW-ABC123",
    });
  });

  it("maps a one-off plan and omits empty notes from the ref line", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    const { submitBooking } = await load();
    await submitBooking({ ...booking, plan: "one-off", notes: "" });
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ plan: "one-off", notes: "Ref WW-ABC123" });
  });

  it("reports the API's error code when it refuses", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ ok: false, error: "bad-day" }), { status: 422 }));
    const { submitBooking } = await load();
    expect(await submitBooking(booking)).toEqual({ ok: false, error: "bad-day" });
  });

  it("falls back to the HTTP status when the body isn't JSON", async () => {
    fetchMock.mockResolvedValue(new Response("<html>", { status: 502 }));
    const { submitBooking } = await load();
    expect(await submitBooking(booking)).toEqual({ ok: false, error: "http-502" });
  });

  it("resolves (never throws) when the network fails", async () => {
    fetchMock.mockRejectedValue(new Error("down"));
    const { submitBooking } = await load();
    expect(await submitBooking(booking)).toEqual({ ok: false, error: "unreachable" });
  });

  it("does not call out without an API key", async () => {
    const { submitBooking } = await load({ PACKED_DAY_API_KEY: "" });
    expect(await submitBooking(booking)).toEqual({ ok: false, error: "not-configured" });
    expect(fetchMock).not.toHaveBeenCalled();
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
});
