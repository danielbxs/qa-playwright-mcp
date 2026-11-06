import { useEffect, useState } from "react";
import { Link } from "react-router";
import { bookSlot, getProviderConfig, getSlots, type Slot, type SlotsResponse } from "./api";
import type { Account } from "./authApi";
import { ApiError } from "./http";

type LoadState = "loading" | "ready" | "error";
type BookingNotice = { kind: "success" | "error"; text: string };
type Props = { account: Account | null; onSessionExpired: () => void };

function formatTime(startsAtUtc: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  }).format(new Date(startsAtUtc));
}

export function SlotsPage({ account, onSessionExpired }: Props) {
  const [selectedDate, setSelectedDate] = useState("");
  const [data, setData] = useState<SlotsResponse | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [bookingSlotId, setBookingSlotId] = useState<number | null>(null);
  const [bookingNotice, setBookingNotice] = useState<BookingNotice | null>(null);
  const [slotsRefresh, setSlotsRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    getProviderConfig(controller.signal)
      .then((config) => {
        if (!controller.signal.aborted) {
          setSelectedDate((current) => current || config.defaultDate);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadState("error");
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!selectedDate) return;

    const controller = new AbortController();

    getSlots(selectedDate, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setData(result);
          setLoadState("ready");
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setLoadState("error");
        }
      });

    return () => controller.abort();
  }, [selectedDate, slotsRefresh]);

  async function handleBook(slot: Slot) {
    if (!data) return;

    setBookingSlotId(slot.id);
    setBookingNotice(null);

    try {
      await bookSlot(slot.id);
      setBookingNotice({
        kind: "success",
        text:
          "Appointment booked for " +
          formatTime(slot.startsAtUtc, data.timeZone) +
          " on " +
          selectedDate +
          ".",
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onSessionExpired();
        setBookingNotice({
          kind: "error",
          text: "Your session has ended. Sign in again to book.",
        });
      } else {
        setBookingNotice({
          kind: "error",
          text: error instanceof Error ? error.message : "The booking could not be completed.",
        });
      }
    } finally {
      setBookingSlotId(null);
      setData(null);
      setLoadState("loading");
      setSlotsRefresh((count) => count + 1);
    }
  }

  return (
    <>
        <div className="intro">
          <p className="eyebrow">Book an appointment</p>
          <h1>Find a time that works for you</h1>
          <p className="intro-copy">
            Choose a date to see available 30-minute appointments. Times are shown in the
            provider's time zone.
          </p>
        </div>

        <section className="booking-panel" aria-labelledby="slots-heading">
          <div className="panel-heading">
            <div>
              <h2 id="slots-heading">Appointment times</h2>
              <p>Select a date to view its slots.</p>
            </div>
            {data && <span className="timezone-label">Time zone: {data.timeZone}</span>}
          </div>

          <div className="date-field">
            <label htmlFor="appointment-date">Date</label>
            <input
              id="appointment-date"
              type="date"
              value={selectedDate}
              disabled={bookingSlotId !== null}
              onChange={(event) => {
                setSelectedDate(event.target.value);
                setData(null);
                setBookingNotice(null);
                setLoadState(event.target.value ? "loading" : "ready");
              }}
            />
          </div>

          {bookingNotice && (
            <p
              className={"booking-notice " + bookingNotice.kind}
              role={bookingNotice.kind === "error" ? "alert" : "status"}
            >
              {bookingNotice.text}
              {bookingNotice.kind === "success" && (
                <Link className="notice-link" to="/bookings">See your bookings →</Link>
              )}
            </p>
          )}

          <div className="slot-results" aria-live="polite">
            {loadState === "loading" && (
              <p className="state-message">Loading appointment times...</p>
            )}
            {loadState === "error" && (
              <p className="state-message error-message" role="alert">
                Appointment times could not be loaded. Check that the API is running, then
                refresh this page.
              </p>
            )}
            {loadState === "ready" && !data && (
              <p className="state-message">Choose a date to view appointment times.</p>
            )}
            {loadState === "ready" && data?.slots.length === 0 && (
              <p className="state-message">No appointments are listed for this date.</p>
            )}
            {loadState === "ready" && data && data.slots.length > 0 && (
              <>
                {!account && (
                  <p className="signin-hint">
                    <Link to="/auth/signin">Sign in</Link> to book a time.
                  </p>
                )}
                <ul className="slot-list">
                  {data.slots.map((slot) => (
                    <li className="slot-card" key={slot.id}>
                      <span className="slot-time">
                        {formatTime(slot.startsAtUtc, data.timeZone)}
                      </span>
                      <div className="slot-actions">
                        <span
                          className={
                            slot.available
                              ? "slot-status available"
                              : "slot-status unavailable"
                          }
                        >
                          {slot.available ? "Available" : "Booked"}
                        </span>
                        {slot.available && account && (
                          <button
                            className="book-button"
                            type="button"
                            disabled={bookingSlotId !== null}
                            onClick={() => void handleBook(slot)}
                          >
                            {bookingSlotId === slot.id ? "Booking..." : "Book"}
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </section>

    </>
  );
}
