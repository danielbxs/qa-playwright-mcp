import { expect, test } from "@playwright/test";

test("should reject accessing bookings while unauthenticated", async ({ request }) => {
  const response = await request.get("/bookings");

  expect(response.status()).toBe(401);
  expect(await response.json()).toEqual({ error: "Sign in to view your bookings." });
});
