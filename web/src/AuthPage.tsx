import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { registerAccount, signIn, type Account } from "./authApi";
import { ApiError } from "./http";

type AuthStatus = "checking" | "ready" | "error";
type Mode = "signin" | "register";
type FieldName = "name" | "email" | "password";
type FieldErrors = Partial<Record<FieldName, string>>;

function isFieldName(value: string | null): value is FieldName {
  return value === "name" || value === "email" || value === "password";
}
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
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setFieldErrors({});
    setFormError(null);

    try {
      if (mode === "register") {
        await registerAccount(name, email, password);
        navigate("/auth/signin", { replace: true, state: { registered: true, email } });
      } else {
        const signedInAccount = await signIn(email, password);
        onAccountChange(signedInAccount);
        navigate(routeState?.from ?? "/", { replace: true });
      }
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "The request could not be completed.";
      if (caught instanceof ApiError && isFieldName(caught.field)) {
        setFieldErrors({ [caught.field]: message });
      } else {
        setFormError(message);
      }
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
          <form className="auth-form" onSubmit={handleSubmit} aria-busy={busy} noValidate>
            {mode === "register" && (
              <div className="form-field">
                <label htmlFor="account-name">Name</label>
                <input
                  id="account-name"
                  autoComplete="name"
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={fieldErrors.name ? "name-hint name-error" : "name-hint"}
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    setFieldErrors((current) => ({ ...current, name: undefined }));
                  }}
                />
                <span className="field-hint" id="name-hint">Letters and spaces only</span>
                {fieldErrors.name && <span className="field-error" id="name-error" role="alert">{fieldErrors.name}</span>}
              </div>
            )}
            <div className="form-field">
              <label htmlFor="account-email">Email</label>
              <input
                id="account-email"
                type="email"
                autoComplete="email"
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? "email-error" : undefined}
                value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setFieldErrors((current) => ({ ...current, email: undefined }));
                    setFormError(null);
                  }}
              />
                {fieldErrors.email && <span className="field-error" id="email-error" role="alert">{fieldErrors.email}</span>}
            </div>
            <div className="form-field">
              <label htmlFor="account-password">Password</label>
              <input
                id="account-password"
                type={showPassword ? "text" : "password"}
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={mode === "register"
                    ? fieldErrors.password ? "password-hint password-error" : "password-hint"
                    : fieldErrors.password ? "password-error" : undefined}
                value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setFieldErrors((current) => ({ ...current, password: undefined }));
                    setFormError(null);
                  }}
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
                <span className="field-hint" id="password-hint">8 to 128 characters, including a non-space character</span>
              )}
              {fieldErrors.password && <span className="field-error" id="password-error" role="alert">{fieldErrors.password}</span>}
            </div>
            {formError && <p className="form-error" role="alert">{formError}</p>}
            <button className="primary-button" type="submit" disabled={busy}>
              {mode === "register" ? "Create account" : "Sign in"}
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
