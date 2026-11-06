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

export type ProviderConfig = {
  timeZone: string;
  defaultDate: string;
};

export async function getProviderConfig(signal: AbortSignal): Promise<ProviderConfig> {
  const response = await fetch("/api/config", { signal });
  return readJson<ProviderConfig>(response);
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

export type BookingDetailResponse = BookingDetails & { timeZone: string };

export async function getBooking(bookingId: string, signal: AbortSignal): Promise<BookingDetailResponse> {
  const response = await fetch(`/api/bookings/${encodeURIComponent(bookingId)}`, {
    credentials: "same-origin",
    signal,
  });
  return readJson<BookingDetailResponse>(response);
}

export async function cancelBooking(bookingId: number): Promise<BookingDetails> {
  const response = await fetch(`/api/bookings/${bookingId}/cancel`, {
    method: "POST",
    credentials: "same-origin",
  });
  return readJson<BookingDetails>(response);
}

export type MyBookingsResponse = {
  timeZone: string;
  bookings: BookingDetails[];
};

export async function getMyBookings(signal: AbortSignal): Promise<MyBookingsResponse> {
  const response = await fetch("/api/bookings", {
    credentials: "same-origin",
    signal,
  });
  return readJson<MyBookingsResponse>(response);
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
