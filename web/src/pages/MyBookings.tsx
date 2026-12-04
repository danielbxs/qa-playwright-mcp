import { useEffect, useState } from "react";
import { cancelBooking, getMyBookings, type MyBookingsResponse } from "../api/bookingApi";
import { BookingCard } from "../components/BookingCard";

type LoadState = "loading" | "ready" | "error";
type Notice = { kind: "success" | "error"; text: string };

export function MyBookings() {
  const [data, setData] = useState<MyBookingsResponse | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  async function handleCancel(bookingId: number) {
    setCancellingId(bookingId);
    setNotice(null);

    try {
      const cancelled = await cancelBooking(bookingId);
      setData(
        (current) =>
          current && {
            ...current,
            bookings: current.bookings.map((booking) =>
              booking.id === bookingId ? cancelled : booking,
            ),
          },
      );
      setNotice({ kind: "success", text: "Your booking has been cancelled." });
    } catch (error) {
      setNotice({
        kind: "error",
        text:
          error instanceof Error ? error.message : "Cancellation could not be completed.",
      });
    } finally {
      setCancellingId(null);
      setConfirmingId(null);
    }
  }

  useEffect(() => {
    const controller = new AbortController();

    getMyBookings(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setData(result);
          setLoadState("ready");
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadState("error");
      });

    return () => controller.abort();
  }, []);

  const orderedBookings = [...(data?.bookings ?? [])].sort((first, second) => {
    if (first.status === second.status) return 0;
    return first.status === "active" ? -1 : 1;
  });

  return (
    <section
      className="bookings-panel"
      id="my-bookings"
      aria-labelledby="bookings-heading"
    >
      <div className="panel-heading">
        <h1 id="bookings-heading">My Bookings</h1>
        {data && <span className="timezone-label">Time zone: {data.timeZone}</span>}
      </div>
      {notice && (
        <p
          className={`booking-notice ${notice.kind}`}
          role={notice.kind === "error" ? "alert" : "status"}
        >
          {notice.text}
        </p>
      )}
      {loadState === "loading" && (
        <p className="state-message">Loading your bookings...</p>
      )}
      {loadState === "error" && (
        <p className="state-message error-message" role="alert">
          Your bookings could not be loaded. Please refresh the page.
        </p>
      )}
      {loadState === "ready" && data?.bookings.length === 0 && (
        <p className="state-message">You have no bookings yet.</p>
      )}
      {loadState === "ready" && data && data.bookings.length > 0 && (
        <ul className="my-bookings-list">
          {orderedBookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              timeZone={data.timeZone}
              confirming={confirmingId === booking.id}
              cancellingId={cancellingId}
              onConfirm={setConfirmingId}
              onCancel={(id) => void handleCancel(id)}
              onKeep={() => setConfirmingId(null)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
