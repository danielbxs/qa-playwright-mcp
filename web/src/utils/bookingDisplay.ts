import type { BookingDetails } from "../api/bookingApi";

export function bookingDisplayStatus(
  booking: Pick<BookingDetails, "status" | "startsAtUtc">,
  now = Date.now(),
): "Booked" | "Past" | "Cancelled" {
  if (booking.status === "cancelled") return "Cancelled";
  return new Date(booking.startsAtUtc).getTime() <= now ? "Past" : "Booked";
}
