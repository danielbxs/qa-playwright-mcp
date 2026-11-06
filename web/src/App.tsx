import { useEffect, useState, type ReactNode } from "react";
import { Link, Navigate, NavLink, Route, Routes, useLocation } from "react-router";
import { AccountPage } from "./AccountPage";
import { AuthPage } from "./AuthPage";
import { getCurrentAccount, type Account } from "./authApi";
import { BookingDetailPage } from "./BookingDetailPage";
import { MyBookings } from "./MyBookings";
import { SlotsPage } from "./SlotsPage";
import "./App.css";

type AuthStatus = "checking" | "ready" | "error";

function RequireAccount({
  account,
  status,
  children,
}: {
  account: Account | null;
  status: AuthStatus;
  children: ReactNode;
}) {
  const location = useLocation();

  if (status === "checking") {
    return <p className="state-message">Checking your session...</p>;
  }
  if (status === "error") {
    return (
      <p className="state-message error-message" role="alert">
        Could not check your session. Check that the API is running, then refresh this page.
      </p>
    );
  }
  if (!account) {
    return (
      <section className="account-panel">
        <h1>Sign in required</h1>
        <p>Sign in to view your bookings and account.</p>
        <Link to="/auth/signin" state={{ from: location.pathname }}>
          Sign in
        </Link>
      </section>
    );
  }
  return children;
}

function App() {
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
        if (!controller.signal.aborted) setAuthStatus("error");
      });

    return () => controller.abort();
  }, []);

  return (
    <div className="app-shell">
      <header className="site-header">
        <Link className="brand" to="/">Appointment Booking</Link>
        <nav className="header-links" aria-label="Main navigation">
          <NavLink to="/" end>Appointments</NavLink>
          {account ? (
            <>
              <NavLink to="/bookings">My Bookings</NavLink>
              <NavLink to="/account">{account.name}</NavLink>
            </>
          ) : (
            <>
              <NavLink to="/auth/signin">Sign in</NavLink>
              <NavLink to="/auth/register">Create account</NavLink>
            </>
          )}
        </nav>
      </header>

      <main className="page-content">
        <Routes>
          <Route
            path="/"
            element={<SlotsPage account={account} onSessionExpired={() => setAccount(null)} />}
          />
          <Route
            path="/bookings"
            element={
              <RequireAccount account={account} status={authStatus}>
                <MyBookings />
              </RequireAccount>
            }
          />
          <Route
            path="/bookings/:id"
            element={
              <RequireAccount account={account} status={authStatus}>
                <BookingDetailPage />
              </RequireAccount>
            }
          />
          <Route
            path="/account"
            element={
              <RequireAccount account={account} status={authStatus}>
                <AccountPage account={account} onAccountChange={setAccount} />
              </RequireAccount>
            }
          />
          <Route
            path="/auth/signin"
            element={<AuthPage key="signin" mode="signin" status={authStatus} account={account} onAccountChange={setAccount} />}
          />
          <Route
            path="/auth/register"
            element={<AuthPage key="register" mode="register" status={authStatus} account={account} onAccountChange={setAccount} />}
          />
          <Route path="/auth/*" element={<Navigate to="/auth/signin" replace />} />
          <Route
            path="*"
            element={
              <section className="booking-panel">
                <h1>Page not found</h1>
                <Link to="/">View appointments</Link>
              </section>
            }
          />
        </Routes>
      </main>
    </div>
  );
}

export default App;
