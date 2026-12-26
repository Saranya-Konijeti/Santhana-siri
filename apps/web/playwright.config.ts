import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  outputDir: "./test-results",
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:3000",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: [
    {
      command: "pnpm --dir ../.. dev:api",
      url: "http://localhost:3001/health",
      reuseExistingServer: true,
      timeout: 120_000,
      env: { API_RATE_LIMIT_MAX_REQUESTS: "1000" },
    },
    {
      command: "node ../../node_modules/next/dist/bin/next dev",
      url: "http://localhost:3000",
      reuseExistingServer: true,
      timeout: 120_000,
    },
  ],
});
