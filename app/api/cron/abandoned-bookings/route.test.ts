// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const run = vi.hoisted(() => vi.fn());
vi.mock("@/lib/cron", () => ({ runAbandonedBookingReminders: run }));

import { GET } from "./route";

const call = (path = "", headers: Record<string, string> = {}) =>
  GET(new NextRequest(`http://localhost/api/cron/abandoned-bookings${path}`, { headers }));

beforeEach(() => {
  run.mockReset().mockResolvedValue({ candidates: 2, sent: 1 });
});

describe("GET /api/cron/abandoned-bookings", () => {
  describe("with CRON_SECRET set", () => {
    beforeEach(() => vi.stubEnv("CRON_SECRET", "s3cret"));

    it("rejects a request with no credentials", async () => {
      const res = await call();
      expect(res.status).toBe(401);
      expect(run).not.toHaveBeenCalled();
    });

    it("rejects the wrong bearer token", async () => {
      expect((await call("", { authorization: "Bearer nope" })).status).toBe(401);
    });

    it("rejects the wrong ?secret", async () => {
      expect((await call("?secret=nope")).status).toBe(401);
    });

    it("accepts the Vercel Cron bearer token", async () => {
      const res = await call("", { authorization: "Bearer s3cret" });
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ candidates: 2, sent: 1 });
    });

    it("accepts a manual ?secret=", async () => {
      expect((await call("?secret=s3cret")).status).toBe(200);
      expect(run).toHaveBeenCalledOnce();
    });
  });

  it("is open when CRON_SECRET is unset", async () => {
    vi.stubEnv("CRON_SECRET", "");
    expect((await call()).status).toBe(200);
  });
});
