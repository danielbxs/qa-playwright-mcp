import { useEffect, useState } from "react";
import { getSlots, type SlotsResponse } from "./api";
import { AuthPanel } from "./AuthPanel";
import { getCurrentAccount, type Account } from "./authApi";
import "./App.css";

type LoadState = "loading" | "ready" | "error";
type AuthStatus = "checking" | "ready" | "error";

function tomorrowUtc(): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

function formatTime(startsAtUtc: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  }).format(new Date(startsAtUtc));
}

function App() {
  const [selectedDate, setSelectedDate] = useState(tomorrowUtc);
  const [data, setData] = useState<SlotsResponse | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [account, setAccount] = useState<Account | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus>("checking");

  useEffect(() => {
    const controller = new AbortController();

    getCurrentAccount(controller.signal)
      .then((currentAccount) => {
        if (!controller.signal.aborted) {
          setAccount(currentAccount);
          setAuthStatus("ready");
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setAuthStatus("error");
        }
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
  }, [selectedDate]);

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="brand">Appointment Booking</div>
        <a className="account-link" href="#account">
          {account ? account.name : "Your account"}
        </a>
      </header>

      <main className="page-content">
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
              onChange={(event) => {
                setSelectedDate(event.target.value);
                setData(null);
                setLoadState(event.target.value ? "loading" : "ready");
              }}
            />
          </div>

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
              <ul className="slot-list">
                {data.slots.map((slot) => (
                  <li className="slot-card" key={slot.id}>
                    <span className="slot-time">
                      {formatTime(slot.startsAtUtc, data.timeZone)}
                    </span>
                    <span
                      className={
                        slot.available
                          ? "slot-status available"
                          : "slot-status unavailable"
                      }
                    >
                      {slot.available ? "Available" : "Booked"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <AuthPanel account={account} status={authStatus} onAccountChange={setAccount} />
      </main>
    </div>
  );
}

export default App;
