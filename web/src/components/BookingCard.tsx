import { Link } from "react-router";
import type { BookingDetails } from "../api/bookingApi";
import { bookingDisplayStatus } from "../utils/bookingDisplay";
import { formatAppointment } from "../utils/formatAppointment";

type Props = {
  booking: BookingDetails;
  timeZone: string;
  confirming: boolean;
  cancellingId: number | null;
  onConfirm: (bookingId: number) => void;
  onCancel: (bookingId: number) => void;
  onKeep: () => void;
};

export function BookingCard({
  booking,
  timeZone,
  confirming,
  cancellingId,
  onConfirm,
  onCancel,
  onKeep,
}: Props) {
  const appointment = formatAppointment(booking.startsAtUtc, timeZone);
  const displayStatus = bookingDisplayStatus(booking);
  const isPast = displayStatus === "Past";

  return (
    <li className="my-booking-card" data-testid={`booking-${booking.id}`}>
      <div>
        <strong>
          <Link to={`/bookings/${booking.id}`}>Appointment #{booking.id}</Link>
        </strong>
        <span className="booking-appointment">{appointment}</span>
      </div>
      <span className={`booking-status ${displayStatus.toLowerCase()}`}>
        {displayStatus}
      </span>
      {booking.status === "active" && !isPast && (
        <div className="cancel-action">
          {confirming ? (
            <div
              className="cancel-confirmation"
              role="group"
              aria-label={`Cancel appointment ${booking.id}`}
            >
              <span>Cancel this booking?</span>
              <div className="cancel-confirmation-buttons">
                <button
                  className="primary-button"
                  type="button"
                  disabled={cancellingId !== null}
                  onClick={() => onCancel(booking.id)}
                >
                  {cancellingId === booking.id ? "Cancelling..." : "Confirm cancellation"}
                </button>
                <button
                  className="keep-button"
                  type="button"
                  disabled={cancellingId !== null}
                  onClick={onKeep}
                >
                  Keep booking
                </button>
              </div>
            </div>
          ) : (
            <>
              <button
                className="secondary-button"
                type="button"
                disabled={!booking.canCancel || cancellingId !== null}
                onClick={() => onConfirm(booking.id)}
              >
                Cancel booking
              </button>
              {!booking.canCancel && (
                <span>Bookings can only be cancelled with more than 24 hours' notice.</span>
              )}
            </>
          )}
        </div>
      )}
    </li>
  );
}
