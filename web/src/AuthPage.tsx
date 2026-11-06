import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { registerAccount, signIn, type Account } from "./authApi";

type AuthStatus = "checking" | "ready" | "error";
type Mode = "signin" | "register";
type Props = {
  mode: Mode;
  status: AuthStatus;
  account: Account | null;
  onAccountChange: (account: Account) => void;
};

export function AuthPage({ mode, status, account, onAccountChange }: Props) {
  const navigate = useNavigate();
  const location = useLocation();
  const routeState = location.state as { from?: string; email?: string; registered?: boolean; signedOut?: boolean } | null;
  const [name, setName] = useState("");
  const [email, setEmail] = useState(routeState?.email ?? "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      if (mode === "register") {
        await registerAccount(name, email, password);
        setPassword("");
        navigate("/auth/signin", { replace: true, state: { registered: true, email } });
      } else {
        const signedInAccount = await signIn(email, password);
        setPassword("");
        onAccountChange(signedInAccount);
        navigate(routeState?.from ?? "/bookings", { replace: true });
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The request could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  if (account) {
    return (
      <section className="account-panel auth-page">
        <h1>You're signed in</h1>
        <p>Signed in as {account.name}.</p>
        <Link to="/bookings">View My Bookings</Link>
      </section>
    );
  }

  return (
    <section className="account-panel auth-page" aria-labelledby="auth-heading">
      <p className="eyebrow">Your account</p>
      <h1 id="auth-heading">{mode === "register" ? "Create account" : "Sign in"}</h1>
      <p className="intro-copy">
        {mode === "register"
          ? "Create an account to book and manage appointments."
          : "Sign in to see and manage your appointments."}
      </p>

      {status === "checking" && <p className="account-message">Checking your session...</p>}
      {status === "error" && (
        <p className="account-message error-message" role="alert">
          Could not check your session. Check that the API is running, then refresh this page.
        </p>
      )}
      {status === "ready" && (
        <>
          {routeState?.registered && mode === "signin" && (
            <p className="account-message success-message" role="status">
              Account created. Sign in to continue.
            </p>
          )}
          {routeState?.signedOut && mode === "signin" && (
            <p className="account-message success-message" role="status">
              You have signed out.
            </p>
          )}
          {error && <p className="account-message error-message" role="alert">{error}</p>}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {mode === "register" && (
              <div className="form-field">
                <label htmlFor="account-name">Name</label>
                <input
                  id="account-name"
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
                <span className="field-hint">Letters and spaces only</span>
              </div>
            )}
            <div className="form-field">
              <label htmlFor="account-email">Email</label>
              <input
                id="account-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="account-password">Password</label>
              <input
                id="account-password"
                type={showPassword ? "text" : "password"}
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <button
                className="password-toggle"
                type="button"
                aria-pressed={showPassword}
                onClick={() => setShowPassword((shown) => !shown)}
              >
                {showPassword ? "Hide password" : "Show password"}
              </button>
              {mode === "register" && (
                <span className="field-hint">8 to 128 characters, including a non-space character</span>
              )}
            </div>
            <button className="primary-button" type="submit" disabled={busy}>
              {busy ? "Please wait..." : mode === "register" ? "Create account" : "Sign in"}
            </button>
          </form>
          <p className="auth-switch">
            {mode === "register" ? (
              <>Already have an account? <Link to="/auth/signin">Sign in</Link></>
            ) : (
              <>New here? <Link to="/auth/register">Create an account</Link></>
            )}
          </p>
        </>
      )}
    </section>
  );
}
