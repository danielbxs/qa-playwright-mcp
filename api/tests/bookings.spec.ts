import { expect, test } from "@playwright/test";
import { registerAndSignIn } from "./helpers/auth.js";
import {
  checkSlotStatus,
  countBookingsForSlot,
  createFutureSlot,
  createPastSlot,
} from "./helpers/slots.js";
import { checkIfBookingIsActive, createActiveBooking } from "./helpers/bookings.js";
import { addMilliseconds, subHours } from "date-fns";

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

test("TC-API-03: Booking rejects invalid or unknown slot IDs", async ({ request }) => {
  // Signing in a new customer with no bookings
  await registerAndSignIn(request);

  // Checking missing and invalid slot IDs
  const emptyBodyResponse = await request.post("/bookings", { data: {} });
  expect(emptyBodyResponse.status()).toBe(400);
  expect(await emptyBodyResponse.json()).toEqual({
    error: "A valid slot ID is required.",
  });

  const negativeIdResponse = await request.post("/bookings", { data: { slotId: -1 } });
  expect(negativeIdResponse.status()).toBe(400);
  expect(await negativeIdResponse.json()).toEqual({
    error: "A valid slot ID is required.",
  });

  const fractionalIdResponse = await request.post("/bookings", { data: { slotId: 1.5 } });
  expect(fractionalIdResponse.status()).toBe(400);
  expect(await fractionalIdResponse.json()).toEqual({
    error: "A valid slot ID is required.",
  });

  // Checking a valid ID that does not match any slot
  const inexistentBookingResponse = await request.post("/bookings", {
    data: { slotId: Number.MAX_SAFE_INTEGER },
  });
  expect(inexistentBookingResponse.status()).toBe(404);
  expect(await inexistentBookingResponse.json()).toEqual({ error: "Slot not found." });

  // Checking that none of the rejected requests created a booking
  const checkBookingsResponse = await request.get("/bookings");
  expect(checkBookingsResponse.status()).toBe(200);
  expect(await checkBookingsResponse.json()).toEqual(
    expect.objectContaining({ bookings: [] }),
  );
});

test("TC-API-04: Cannot book a slot without being signed in", async ({ request }) => {
  // Creating an available future slot without signing in
  const slot = createFutureSlot();

  // Checking that booking without a session is rejected
  const signedOutBookingResponse = await request.post("/bookings", {
    data: { slotId: slot.id },
  });
  expect(signedOutBookingResponse.status()).toBe(401);
  expect(await signedOutBookingResponse.json()).toEqual({
    error: "Sign in to book an appointment.",
  });

  // Checking that the slot is still available and no booking was saved
  await checkSlotStatus(request, slot, true);
  const slotBookings = countBookingsForSlot(slot.id);
  expect(slotBookings).toBe(0);
});

test("TC-API-05: Cannot book a slot in the past", async ({ request }) => {
  // Creating a past slot and signing in a new customer
  const slot = createPastSlot();
  await registerAndSignIn(request);

  // Checking that the API rejects the past appointment time
  const pastSlotBookingResponse = await request.post("/bookings", {
    data: { slotId: slot.id },
  });
  expect(pastSlotBookingResponse.status()).toBe(409);
  expect(await pastSlotBookingResponse.json()).toEqual({
    error: "This appointment time has passed.",
  });

  // Checking that neither the customer nor the slot has a booking
  const checkBookingsResponse = await request.get("/bookings");
  expect(checkBookingsResponse.status()).toBe(200);
  expect(await checkBookingsResponse.json()).toEqual(
    expect.objectContaining({ bookings: [] }),
  );

  const slotBookings = countBookingsForSlot(slot.id);
  expect(slotBookings).toBe(0);
});

test("TC-API-06: Signed-out customer cannot cancel a booking", async ({ playwright }) => {
  // Creating separate owner and signed-out request contexts
  const ownerContext = await playwright.request.newContext({
    baseURL: "http://127.0.0.1:3001",
  });
  const signedOutContext = await playwright.request.newContext({
    baseURL: "http://127.0.0.1:3001",
  });
  try {
    // Creating an active booking for the signed-in owner
    await registerAndSignIn(ownerContext);
    const slot = createFutureSlot();
    const { booking } = await createActiveBooking(ownerContext, slot);

    // Attempting cancellation without a session
    const signedOutCancellationResponse = await signedOutContext.post(
      `/bookings/${booking.id}/cancel`,
    );
    expect(signedOutCancellationResponse.status()).toBe(401);
    expect(await signedOutCancellationResponse.json()).toEqual({
      error: "Sign in to cancel a booking.",
    });

    // Checking that the booking and slot remain unchanged
    await checkIfBookingIsActive(ownerContext, booking.id, slot.id, slot.startsAtUtc);

    await checkSlotStatus(ownerContext, slot, false);
  } finally {
    await ownerContext.dispose();
    await signedOutContext.dispose();
  }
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

    // Checking that the slot is available before either customer books it
    await checkSlotStatus(request, slot, true);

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
    await checkSlotStatus(request, slot, false);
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
    await checkSlotStatus(request, slot, false);
  } finally {
    await contextB.dispose();
  }
});

test("TC-13-01: Cancellation is rejected at and below the 24-hour cutoff", async ({
  request,
}) => {
  // Registering, signing in, and creating an active booking
  await registerAndSignIn(request);
  const { slot, booking } = await createActiveBooking(request);

  // Getting the start time, and calculating timestamp for exactly 24h before the booking start time
  const startMs = new Date(slot.startsAtUtc).getTime();
  const exactly24HoursBefore = subHours(startMs, 24);

  // Ensuring cancellation fails at exactly 24h
  const exactCancellationResponse = await request.post(`/bookings/${booking.id}/cancel`, {
    headers: { "x-test-now": exactly24HoursBefore.toISOString() },
  });
  expect(exactCancellationResponse.status()).toBe(409);
  expect(await exactCancellationResponse.json()).toEqual({
    error: "Bookings require more than 24 hours' cancellation notice.",
  });

  // Checking if booking is active
  await checkIfBookingIsActive(request, booking.id, slot.id, slot.startsAtUtc);

  // Checking if slot remains unavailable
  await checkSlotStatus(request, slot, false);

  // Ensuring cancellation fails after 24h
  const oneMillisecondInsideCutoff = addMilliseconds(exactly24HoursBefore, 1);

  const afterCancellationResponse = await request.post(`/bookings/${booking.id}/cancel`, {
    headers: { "x-test-now": oneMillisecondInsideCutoff.toISOString() },
  });
  expect(afterCancellationResponse.status()).toBe(409);
  expect(await afterCancellationResponse.json()).toEqual({
    error: "Bookings require more than 24 hours' cancellation notice.",
  });

  // Checking if booking is active
  await checkIfBookingIsActive(request, booking.id, slot.id, slot.startsAtUtc);

  // Checking if slot remains unavailable
  await checkSlotStatus(request, slot, false);
});
