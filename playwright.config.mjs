import { defineConfig } from "@playwright/test"
export default defineConfig({
  testDir: "./tests/browser",
  workers: 1,
  timeout: 60000,
  expect: { timeout: 12000 },
  use: {
    browserName: "chromium",
    channel: process.env.GENESIS_BROWSER || "chrome",
    viewport: { width: 1366, height: 820 },
    trace: "retain-on-failure",
  },
  reporter: "list",
})
