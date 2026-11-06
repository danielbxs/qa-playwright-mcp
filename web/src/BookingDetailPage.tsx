import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { getBooking, type BookingDetailResponse } from "./api";
import { ApiError } from "./http";

function formatAppointment(startsAtUtc: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone,
    timeZoneName: "short",
  }).format(new Date(startsAtUtc));
}

function BookingDetailLoader({ bookingId }: { bookingId: string }) {
  const [booking, setBooking] = useState<BookingDetailResponse | null>(null);
  const [error, setError] = useState<{ status: number; message: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    getBooking(bookingId, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setBooking(result);
          setLoading(false);
        }
      })
      .catch((caught) => {
        if (!controller.signal.aborted) {
          setError({
            status: caught instanceof ApiError ? caught.status : 0,
            message: caught instanceof Error ? caught.message : "The booking could not be loaded.",
          });
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [bookingId]);

  return (
    <section className="bookings-panel booking-detail" aria-labelledby="detail-heading">
      <p className="eyebrow">My Bookings</p>
      <h1 id="detail-heading">Booking details</h1>
      {loading && <p className="state-message">Loading booking...</p>}
      {error && (
        <div className="state-message error-message" role="alert">
          <p>{error.status === 404 ? "Booking not found." : error.message}</p>
          {error.status === 401 && <Link to="/auth/signin">Sign in</Link>}
        </div>
      )}
      {booking && (
        <div className="detail-fields">
          <p><strong>Booking</strong><span>#{booking.id}</span></p>
          <p><strong>Appointment</strong><span>{formatAppointment(booking.startsAtUtc, booking.timeZone)}</span></p>
          <p><strong>Time zone</strong><span>{booking.timeZone}</span></p>
          <p><strong>Status</strong><span>{booking.status === "active" ? "Booked" : "Cancelled"}</span></p>
          {booking.status === "active" && !booking.canCancel && (
            <p className="field-hint">Bookings can only be cancelled with more than 24 hours' notice.</p>
          )}
        </div>
      )}
      <Link className="text-link" to="/bookings">Back to My Bookings</Link>
    </section>
  );
}

export function BookingDetailPage() {
  const { id } = useParams();
  return <BookingDetailLoader key={id} bookingId={id ?? ""} />;
}
