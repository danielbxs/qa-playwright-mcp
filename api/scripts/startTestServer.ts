import { rmSync } from "node:fs";

if (process.env.BOOKING_DB_PATH !== "./data/playwright.sqlite") {
  throw new Error("Test server must use the Playwright database.");
}

rmSync(new URL("../data/playwright.sqlite", import.meta.url), { force: true });

const { createApp } = await import("../src/app.js");
const port = Number(process.env.PORT ?? 3001);

createApp((req) => {
  const testNow = req.header("x-test-now");
  if (testNow === undefined) return new Date();

  const now = new Date(testNow);
  if (Number.isNaN(now.getTime()) || now.toISOString() !== testNow) {
    throw new Error("Invalid x-test-now timestamp.");
  }
  return now;
}).listen(port, () => {
  console.log(`Listening to requests on port ${port}`);
});
