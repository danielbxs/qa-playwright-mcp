import { readJson } from "./http";

export type Slot = {
  id: number
  startsAtUtc: string
  available: boolean
}

export type SlotsResponse = {
  date: string
  timeZone: string
  slots: Slot[]
}

export type Booking = {
  id: number;
  slotId: number;
  status: "active";
};

export type BookingDetails = {
  id: number;
  slotId: number;
  startsAtUtc: string;
  status: "active" | "cancelled";
  canCancel: boolean;
};

export async function cancelBooking(bookingId: number): Promise<BookingDetails> {
  const response = await fetch(`/api/bookings/${bookingId}/cancel`, {
    method: "POST",
    credentials: "same-origin",
  });
  return readJson<BookingDetails>(response);
}

export async function getMyBookings(signal: AbortSignal): Promise<BookingDetails[]> {
  const response = await fetch("/api/bookings", {
    credentials: "same-origin",
    signal,
  });
  const result = await readJson<{ bookings: BookingDetails[] }>(response);
  return result.bookings;
}

export async function getSlots(date: string, signal: AbortSignal): Promise<SlotsResponse> {
  const response = await fetch('/api/slots?date=' + encodeURIComponent(date), { signal })
  return readJson<SlotsResponse>(response)
}

export async function bookSlot(slotId: number): Promise<Booking> {
  const response = await fetch("/api/bookings", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ slotId }),
  });
  return readJson<Booking>(response);
}
