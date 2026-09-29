// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const run = vi.hoisted(() => vi.fn());
vi.mock("@/lib/cron", () => ({ runBinDayHealthCheck: run }));

import { GET } from "./route";

const call = (headers: Record<string, string> = {}) =>
  GET(new NextRequest("http://localhost/api/bin-day/health", { headers }));

beforeEach(() => {
  run.mockReset();
  vi.stubEnv("CRON_SECRET", "s3cret");
});

describe("GET /api/bin-day/health", () => {
  it("requires the cron secret", async () => {
    expect((await call()).status).toBe(401);
    expect(run).not.toHaveBeenCalled();
  });

  it("returns 200 when every adapter is healthy", async () => {
    run.mockResolvedValue({ ok: true, results: [], prunedDrafts: 0 });
    const res = await call({ authorization: "Bearer s3cret" });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true });
  });

  it("returns 503 when an adapter is broken so monitors notice", async () => {
    run.mockResolvedValue({ ok: false, results: [{ ok: false }], prunedDrafts: 0 });
    expect((await call({ authorization: "Bearer s3cret" })).status).toBe(503);
  });
});
