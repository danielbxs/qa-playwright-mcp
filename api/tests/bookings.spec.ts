import { expect, test } from "@playwright/test";
import { registerAndSignIn } from "./helpers/auth.js";
import { createFutureSlot } from "./helpers/slots.js";

test("should reject accessing bookings while unauthenticated", async ({ request }) => {
  const response = await request.get("/bookings");

  expect(response.status()).toBe(401);
  expect(await response.json()).toEqual({ error: "Sign in to view your bookings." });
});

test("creates an active booking for an available slot", async ({ request }) => {
  await registerAndSignIn(request);
  const slot = createFutureSlot();

  const bookingCreationResponse = await request.post("/bookings", {
    data: { slotId: slot.id },
  });
  expect(bookingCreationResponse.status()).toBe(201);

  const bookingData = await bookingCreationResponse.json();
  expect(Number.isSafeInteger(bookingData.id)).toBe(true);
  expect(bookingData.id).toBeGreaterThan(0);
  expect(bookingData.slotId).toEqual(slot.id);
  expect(bookingData.status).toBe("active");

  const myBookingsResponse = await request.get("/bookings");
  expect(myBookingsResponse.status()).toBe(200);
  const myBookingsData = await myBookingsResponse.json();
  const myBookings = myBookingsData.bookings;
  expect(myBookings).toEqual([
    expect.objectContaining({
      id: bookingData.id,
      slotId: slot.id,
      startsAtUtc: slot.startsAtUtc,
      status: "active",
    }),
  ]);
});
