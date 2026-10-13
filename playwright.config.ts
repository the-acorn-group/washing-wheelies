import { defineConfig, devices } from "@playwright/test";

const PORT = 3417;
const MOCK_PORT = 4417;

// The site runs as `next build && next start` with dummy env: no database, no
// Resend key, and Packed Day pointed at a local mock (e2e/mock-packed-day.mjs)
// because the server actions call it server-side, out of reach of page.route.
// The booking form is read from the same mock, and the browser books through it.
const env = {
  NEXT_PUBLIC_SENTRY_DISABLED: "1",
  PACKED_DAY_API_URL: `http://127.0.0.1:${MOCK_PORT}/api/v1`,
  PACKED_DAY_API_KEY: "pdk_e2e_dummy",
  // Read at build time, as every NEXT_PUBLIC_ value is.
  NEXT_PUBLIC_PACKED_DAY_URL: `http://127.0.0.1:${MOCK_PORT}`,
  MOCK_PACKED_DAY_PORT: String(MOCK_PORT),
  NEXT_TELEMETRY_DISABLED: "1",
  DATABASE_URL: "",
  RESEND_API_KEY: "",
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
      // Build with dummy DATABASE_URL like CI does (drizzle-kit migrate is not run).
      command: `npx next build && npx next start -p ${PORT}`,
      url: `http://127.0.0.1:${PORT}`,
      env: { ...env, DATABASE_URL: "" },
      timeout: 300_000,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
