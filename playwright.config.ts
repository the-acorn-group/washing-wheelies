import { defineConfig, devices } from "@playwright/test";

const PORT = 3417;
const MOCK_PORT = 4417;

// The site runs as the production build served by wrangler, so the tests see
// the Worker and static assets visitors get, with no Resend key and Packed Day
// pointed at a local mock (e2e/mock-packed-day.mjs), because the forms call
// it from the Worker, out of reach of page.route. The booking form is read
// from the same mock, and the browser books through it.
const workerVars = {
  PACKED_DAY_API_URL: `http://127.0.0.1:${MOCK_PORT}/api/v1`,
  PACKED_DAY_API_KEY: "pdk_e2e_dummy",
  PACKED_DAY_URL: `http://127.0.0.1:${MOCK_PORT}`,
  RESEND_API_KEY: "",
};
const vars = Object.entries(workerVars)
  .map(([name, value]) => `--var ${name}:${value}`)
  .join(" ");

const env = {
  PUBLIC_SENTRY_DISABLED: "1",
  MOCK_PACKED_DAY_PORT: String(MOCK_PORT),
  ASTRO_TELEMETRY_DISABLED: "1",
  WRANGLER_SEND_METRICS: "false",
};

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "node e2e/mock-packed-day.mjs",
      url: `http://127.0.0.1:${MOCK_PORT}/__health`,
      env,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: `npm run build && npx wrangler dev -c dist/server/wrangler.json --ip 127.0.0.1 --port ${PORT} ${vars}`,
      url: `http://127.0.0.1:${PORT}`,
      env,
      timeout: 300_000,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
