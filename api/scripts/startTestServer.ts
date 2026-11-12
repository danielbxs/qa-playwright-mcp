import { rmSync } from "node:fs";

if (process.env.BOOKING_DB_PATH !== "./data/playwright.sqlite") {
  throw new Error("Test server must use the Playwright database.");
}

rmSync(new URL("../data/playwright.sqlite", import.meta.url), { force: true });

await import("../src/server.js");
