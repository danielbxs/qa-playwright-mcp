import { expect, test } from "@playwright/test";
import { registerAndSignIn } from "./helpers/auth.js";
import { countBookingsForSlot, createFutureSlot } from "./helpers/slots.js";
import { createActiveBooking } from "./helpers/bookings.js";
type ApiSlot = { id: number; startsAtUtc: string; available: boolean };

test("TC-API-01: signed-out customer cannot list bookings", async ({ request }) => {
  // Attempting to view bookings without signing in
  const response = await request.get("/bookings");

  // Checking that the request is rejected without revealing bookings
  expect(response.status()).toBe(401);
  expect(await response.json()).toEqual({ error: "Sign in to view your bookings." });
});

test("TC-API-02: signed-in customer can book an available slot", async ({ request }) => {
  // Signing in and creating an available future slot
  await registerAndSignIn(request);
  const slot = createFutureSlot();

  // Booking the slot and checking the successful response
  const bookingCreationResponse = await request.post("/bookings", {
    data: { slotId: slot.id },
  });
  expect(bookingCreationResponse.status()).toBe(201);

  const bookingData = await bookingCreationResponse.json();
  expect(Number.isSafeInteger(bookingData.id)).toBe(true);
  expect(bookingData.id).toBeGreaterThan(0);
  expect(bookingData.slotId).toEqual(slot.id);
  expect(bookingData.status).toBe("active");

  // Checking that the booking appears in the customer's bookings list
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

test("TC-08-01: two customers cannot book the same slot", async ({
  request,
  playwright,
}, testInfo) => {
  const contextA = request;
  const contextB = await playwright.request.newContext({
    baseURL: testInfo.project.use.baseURL,
  });

  try {
    // Creating accounts A and B, and an available future slot
    await registerAndSignIn(contextA);
    await registerAndSignIn(contextB);

    const slot = createFutureSlot();
    const slotDate = slot.startsAtUtc.slice(0, 10);

    // Checking that the slot is available before either customer books it
    const unbookedSlotResponse = await request.get(`/slots?date=${slotDate}`);
    expect(unbookedSlotResponse.status()).toBe(200);
    const beforeData = (await unbookedSlotResponse.json()) as { slots: ApiSlot[] };
    const unbookedSlot = beforeData.slots.find((s) => s.id === slot.id);
    expect(unbookedSlot).toEqual({
      id: slot.id,
      startsAtUtc: slot.startsAtUtc,
      available: true,
    });

    // Sending both booking requests before waiting for their responses
    const requestA = contextA.post("/bookings", { data: { slotId: slot.id } });
    const requestB = contextB.post("/bookings", { data: { slotId: slot.id } });
    const [responseA, responseB] = await Promise.all([requestA, requestB]);

    // Checking that one customer succeeds and the other receives a conflict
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

    // Checking that only the successful customer can see the booking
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

    // Checking that only one booking was stored and the slot became unavailable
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

test("TC-10-01: another customer cannot view booking details", async ({
  playwright,
  request,
}, testInfo) => {
  const contextA = request;
  const contextB = await playwright.request.newContext({
    baseURL: testInfo.project.use.baseURL,
  });

  try {
    // Creating accounts A and B
    await registerAndSignIn(contextA);
    await registerAndSignIn(contextB);

    // Creating valid booking as customer A and checking it was created successfully
    const { booking: booked, bookingDetails } = await createActiveBooking(contextA);

    // Attempting to view account A's booking with account B
    const unauthorizedCheckBookingResponse = await contextB.get(`/bookings/${booked.id}`);
    expect(unauthorizedCheckBookingResponse.status()).toBe(404);
    const unauthorizedCheckBookingError = await unauthorizedCheckBookingResponse.json();
    expect(unauthorizedCheckBookingError).toEqual({ error: "Booking not found." });

    // Attempting to view an inexistent booking as account B
    const missingIdCheckResponse = await contextB.get(
      `/bookings/${Number.MAX_SAFE_INTEGER}`,
    );
    expect(missingIdCheckResponse.status()).toBe(404);
    const missingIdCheckDetails = await missingIdCheckResponse.json();
    expect(missingIdCheckDetails).toEqual({ error: "Booking not found." });

    // Ensuring account A's booking is still unchanged after B viewing it
    const unchangedBookingResponse = await contextA.get(`/bookings/${booked.id}`);
    expect(unchangedBookingResponse.status()).toBe(200);
    const unchangedBookingDetails = await unchangedBookingResponse.json();
    expect(unchangedBookingDetails).toEqual(bookingDetails);
  } finally {
    await contextB.dispose();
  }
});

test("TC-10-02: another customer cannot cancel a booking", async ({
  playwright,
  request,
}, testInfo) => {
  const contextA = request;
  const contextB = await playwright.request.newContext({
    baseURL: testInfo.project.use.baseURL,
  });

  try {
    // Creating accounts A and B

    await registerAndSignIn(contextA);
    await registerAndSignIn(contextB);

    // Creating valid booking as customer A and checking it was created successfully
    const { slot, booking: booked, bookingDetails } = await createActiveBooking(contextA);

    // Attempting to cancel customer A's booking with customer B's
    const cancelAttemptResponse = await contextB.post(`/bookings/${booked.id}/cancel`);
    expect(cancelAttemptResponse.status()).toBe(404);
    const cancelAttemptError = await cancelAttemptResponse.json();
    expect(cancelAttemptError).toEqual({ error: "Booking not found." });

    // Attempting to cancel an inexisting booking as customer B
    const invalidCancelAttemptResponse = await contextB.post(
      `/bookings/${Number.MAX_SAFE_INTEGER}/cancel`,
    );
    expect(invalidCancelAttemptResponse.status()).toBe(404);
    const invalidCancelAttemptError = await invalidCancelAttemptResponse.json();
    expect(invalidCancelAttemptError).toEqual(cancelAttemptError);

    // Ensure booking created by customer A stays unchanged and active
    const unchangedBookingResponse = await contextA.get(`/bookings/${booked.id}`);
    expect(unchangedBookingResponse.status()).toBe(200);
    const unchangedBookingDetails = await unchangedBookingResponse.json();
    expect(unchangedBookingDetails).toEqual(bookingDetails);

    // Ensure the slot which was booked remains unavailable
    const slotDate = slot.startsAtUtc.slice(0, 10);
    const unavailableSlotResponse = await request.get(`/slots?date=${slotDate}`);
    expect(unavailableSlotResponse.status()).toBe(200);
    const unavailableSlotDetails = (await unavailableSlotResponse.json()) as {
      slots: ApiSlot[];
    };
    const unavailableSlot = unavailableSlotDetails.slots.find((s) => s.id === slot.id);
    expect(unavailableSlot?.available).toBe(false);
  } finally {
    await contextB.dispose();
  }
});
