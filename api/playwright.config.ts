import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3001";

export default defineConfig({
  testDir: "./tests",
  webServer: {
    command: "npm run start:test",
    url: `${baseURL}/health`,
    reuseExistingServer: false,
    stdout: "pipe",
    stderr: "pipe",
    env: { PORT: "3001", BOOKING_DB_PATH: "./data/playwright.sqlite" },
  },
  use: { baseURL },
  reporter: "line",
});
