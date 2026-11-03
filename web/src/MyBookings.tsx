import { useEffect, useState } from "react";
import { getMyBookings, type BookingDetails } from "./api";

type LoadState = "loading" | "ready" | "error";

function formatAppointment(startsAtUtc: string): string {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(new Date(startsAtUtc));
}

export function MyBookings() {
  const [bookings, setBookings] = useState<BookingDetails[]>([]);
  const [loadState, setLoadState] = useState<LoadState>("loading");

  useEffect(() => {
    const controller = new AbortController();

    getMyBookings(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setBookings(result);
          setLoadState("ready");
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadState("error");
      });

    return () => controller.abort();
  }, []);

  return (
    <section
      className="bookings-panel"
      id="my-bookings"
      aria-labelledby="bookings-heading"
    >
      <h2 id="bookings-heading">My Bookings</h2>
      {loadState === "loading" && (
        <p className="state-message">Loading your bookings...</p>
      )}
      {loadState === "error" && (
        <p className="state-message error-message" role="alert">
          Your bookings could not be loaded. Please refresh the page.
        </p>
      )}
      {loadState === "ready" && bookings.length === 0 && (
        <p className="state-message">You have no bookings yet.</p>
      )}
      {loadState === "ready" && bookings.length > 0 && (
        <ul className="my-bookings-list">
          {bookings.map((booking) => (
            <li className="my-booking-card" key={booking.id}>
              <div>
                <strong>Appointment #{booking.id}</strong>
                <span>{formatAppointment(booking.startsAtUtc)}</span>
              </div>
              <span className={`booking-status ${booking.status}`}>
                {booking.status === "active" ? "Booked" : "Cancelled"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
