import { defineConfig } from "@playwright/test";

// End-to-end checks run against a production build, the way the site will be
// served. E2E_BASE_URL points them at a server that is already up; otherwise
// the built app is started on :3001 with email switched off.
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3001";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 120_000,
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL,
    viewport: { width: 1280, height: 900 },
    trace: "retain-on-failure",
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "npm run start -- --port 3001",
        url: baseURL,
        reuseExistingServer: true,
        timeout: 120_000,
        env: { EMAIL_FROM: "" },
      },
});
