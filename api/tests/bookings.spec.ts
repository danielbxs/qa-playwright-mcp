import { expect, test } from "@playwright/test";
import { registerAndSignIn } from "./helpers/auth.js";
import { countBookingsForSlot, createFutureSlot } from "./helpers/slots.js";
type ApiSlot = { id: number; startsAtUtc: string; available: boolean };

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

test("prevents double booking when two customers request the same slot concurrently", async ({
  request,
  playwright,
}, testInfo) => {
  const contextA = request;
  const contextB = await playwright.request.newContext({
    baseURL: testInfo.project.use.baseURL,
  });

  try {
    await registerAndSignIn(contextA);
    await registerAndSignIn(contextB);

    const slot = createFutureSlot();
    const slotDate = slot.startsAtUtc.slice(0, 10);
    const unbookedSlotResponse = await request.get(`/slots?date=${slotDate}`);
    expect(unbookedSlotResponse.status()).toBe(200);
    const beforeData = (await unbookedSlotResponse.json()) as { slots: ApiSlot[] };
    const unbookedSlot = beforeData.slots.find((s) => s.id === slot.id);
    expect(unbookedSlot).toEqual({
      id: slot.id,
      startsAtUtc: slot.startsAtUtc,
      available: true,
    });

    const requestA = contextA.post("/bookings", { data: { slotId: slot.id } });
    const requestB = contextB.post("/bookings", { data: { slotId: slot.id } });
    const [responseA, responseB] = await Promise.all([requestA, requestB]);

    const statuses = [responseA.status(), responseB.status()].sort((a, b) => a - b);

    expect(statuses).toEqual([201, 409]);
    const winningResponse = responseA.status() === 201 ? responseA : responseB;
    const losingResponse = responseA.status() === 409 ? responseA : responseB;

    const winningResponseData = await winningResponse.json();
    expect(Number.isSafeInteger(winningResponseData.id)).toBe(true);
    expect(winningResponseData.id).toBeGreaterThan(0);
    expect(winningResponseData.slotId).toBe(slot.id);
    expect(winningResponseData.status).toBe("active");

    const losingResponseData = await losingResponse.json();
    expect(losingResponseData).toEqual({ error: "This slot has already been booked." });

    const winningContext = responseA.status() === 201 ? contextA : contextB;
    const losingContext = responseA.status() === 409 ? contextA : contextB;

    const winningBookingsResponse = await winningContext.get("/bookings");
    expect(winningBookingsResponse.status()).toBe(200);
    const { bookings: winningBookings } = await winningBookingsResponse.json();
    expect(winningBookings).toEqual([
      expect.objectContaining({
        id: winningResponseData.id,
        slotId: slot.id,
        startsAtUtc: slot.startsAtUtc,
        status: "active",
      }),
    ]);

    const losingBookingsResponse = await losingContext.get("/bookings");
    expect(losingBookingsResponse.status()).toBe(200);
    const { bookings: losingBookings } = await losingBookingsResponse.json();
    expect(losingBookings).toEqual([]);

    expect(countBookingsForSlot(slot.id)).toBe(1);

    const bookedSlotResponse = await request.get(`/slots?date=${slotDate}`);
    expect(bookedSlotResponse.status()).toBe(200);
    const afterData = (await bookedSlotResponse.json()) as { slots: ApiSlot[] };
    const bookedSlot = afterData.slots.find((s) => s.id === slot.id);
    expect(bookedSlot).toEqual({
      id: slot.id,
      startsAtUtc: slot.startsAtUtc,
      available: false,
    });
  } finally {
    await contextB.dispose();
  }
});
