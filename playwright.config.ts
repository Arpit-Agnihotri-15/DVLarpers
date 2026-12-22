import { defineConfig } from "@playwright/test";
const cloudFixture = process.env.SANJAYA_TEST_CLOUDFLARE === "true";
export default defineConfig({
  testDir: "tests",
  workers: 1,
  timeout: 60000,
  expect: { timeout: 18000 },
  use: {
    channel: process.env.TEST_BROWSER || "chrome",
    baseURL: "http://localhost:3180",
    viewport: { width: 390, height: 844 },
  },
  webServer: {
    command: "npm run start -- -p 3180",
    url: "http://localhost:3180",
    reuseExistingServer: !cloudFixture,
    env: cloudFixture
      ? {
          SANJAYA_ENABLE_CLOUD_INTENT: "true",
          SANJAYA_INTENT_PROVIDER: "cloudflare",
          CLOUDFLARE_ACCOUNT_ID: "a".repeat(32),
          CLOUDFLARE_AI_TOKEN: "fixture-no-real-key",
        }
      : undefined,
  },
});
