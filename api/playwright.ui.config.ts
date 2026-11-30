import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:5173";

export default defineConfig({
  testDir: "./tests/ui",
  workers: process.env.CI ? 1 : undefined,
  webServer: [
    {
      command: "npm run start:test",
      url: `http://127.0.0.1:3001/health`,
      reuseExistingServer: false,
      stdout: "pipe",
      stderr: "pipe",
      env: {
        PORT: "3001",
        BOOKING_DB_PATH: "./data/playwright.sqlite",
        PROVIDER_TIME_ZONE: "UTC",
      },
    },
    {
      command: "npm --prefix ../web run dev -- --host 127.0.0.1 --port 5173 --strictPort",
      url: "http://127.0.0.1:5173/",
      reuseExistingServer: false,
      stdout: "pipe",
      stderr: "pipe",
      env: {
        API_PROXY_TARGET: "http://127.0.0.1:3001",
      },
    },
  ],
  use: { baseURL },
  reporter: "line",
});
