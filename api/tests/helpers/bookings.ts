import { expect, type APIRequestContext } from "@playwright/test";
import { createFutureSlot, type Slot } from "./slots.js";

type ActiveBooking = {
  slot: Slot;
  booking: { id: number; slotId: number; status: string };
  bookingDetails: {
    id: number;
    slotId: number;
    startsAtUtc: string;
    status: string;
    canCancel: boolean;
    timeZone: string;
  };
};

export async function createActiveBooking(
  request: APIRequestContext,
): Promise<ActiveBooking> {
  const slot = createFutureSlot();

  const createBookingResponse = await request.post("/bookings", {
    data: { slotId: slot.id },
  });
  expect(createBookingResponse.status()).toBe(201);

  const booking = await createBookingResponse.json();
  expect(Number.isSafeInteger(booking.id)).toBe(true);
  expect(booking.id).toBeGreaterThan(0);
  expect(booking).toEqual(expect.objectContaining({ slotId: slot.id, status: "active" }));

  const bookingResponse = await request.get(`/bookings/${booking.id}`);
  expect(bookingResponse.status()).toBe(200);

  const bookingDetails = await bookingResponse.json();
  expect(bookingDetails).toEqual(
    expect.objectContaining({
      id: booking.id,
      slotId: slot.id,
      startsAtUtc: slot.startsAtUtc,
      status: "active",
    }),
  );

  return { slot, booking, bookingDetails };
}

export async function checkIfBookingIsActive(
  request: APIRequestContext,
  bookingId: number,
  slotId: number,
  slotStartTime: string,
) {
  const checkBookingResponse = await request.get(`/bookings/${bookingId}`);
  expect(checkBookingResponse.status()).toBe(200);
  const bookingDetails = await checkBookingResponse.json();
  expect(bookingDetails.status).toBe("active");
  expect(bookingDetails.slotId).toBe(slotId);
  expect(bookingDetails.startsAtUtc).toBe(slotStartTime);
}
