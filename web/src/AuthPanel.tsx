import { useState, type FormEvent } from "react";
import { registerAccount, signIn, signOut, type Account } from "./authApi";
import { ApiError } from "./http";

type AuthStatus = "checking" | "ready" | "error";
type Mode = "signin" | "register";
type Notice = { kind: "success" | "error"; text: string };

type Props = {
  account: Account | null;
  status: AuthStatus;
  onAccountChange: (account: Account | null) => void;
};

export function AuthPanel({ account, status, onAccountChange }: Props) {
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice(null);

    try {
      if (mode === "register") {
        await registerAccount(name, email, password);
        setMode("signin");
        setPassword("");
        setNotice({ kind: "success", text: "Account created. Sign in to continue." });
      } else {
        const signedInAccount = await signIn(email, password);
        setPassword("");
        onAccountChange(signedInAccount);
      }
    } catch (error) {
      setNotice({
        kind: "error",
        text:
          error instanceof Error ? error.message : "The request could not be completed.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    setBusy(true);
    setNotice(null);

    try {
      await signOut();
      onAccountChange(null);
      setNotice({ kind: "success", text: "You have signed out." });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onAccountChange(null);
        setNotice({ kind: "success", text: "Your session has ended. Sign in again." });
      } else {
        setNotice({ kind: "error", text: "Could not sign out. Please try again." });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="account-panel" id="account" aria-labelledby="account-heading">
      <h2 id="account-heading">Your account</h2>

      {status === "checking" && (
        <p className="account-message">Checking your session...</p>
      )}
      {status === "error" && (
        <p className="account-message error-message" role="alert">
          Could not check your session. Check that the API is running, then refresh this
          page.
        </p>
      )}

      {status === "ready" && account && (
        <div className="account-details">
          <p>
            Signed in as <strong>{account.name}</strong>
          </p>
          <p className="account-email">{account.email}</p>
          <button
            className="secondary-button"
            type="button"
            onClick={handleSignOut}
            disabled={busy}
          >
            {busy ? "Signing out..." : "Sign out"}
          </button>
        </div>
      )}

      {status === "ready" && !account && (
        <>
          <div className="auth-modes" aria-label="Account action">
            <button
              type="button"
              aria-pressed={mode === "signin"}
              disabled={busy}
              onClick={() => {
                setMode("signin");
                setNotice(null);
                setPassword("");
              }}
            >
              Sign in
            </button>
            <button
              type="button"
              aria-pressed={mode === "register"}
              disabled={busy}
              onClick={() => {
                setMode("register");
                setNotice(null);
                setPassword("");
              }}
            >
              Create account
            </button>
          </div>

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
              {busy
                ? "Please wait..."
                : mode === "register"
                  ? "Create account"
                  : "Sign in"}
            </button>
          </form>
        </>
      )}

      {notice && (
        <p
          className={
            "account-message " +
            (notice.kind === "error" ? "error-message" : "success-message")
          }
          role={notice.kind === "error" ? "alert" : "status"}
        >
          {notice.text}
        </p>
      )}
    </section>
  );
}
