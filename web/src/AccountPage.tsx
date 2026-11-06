import { useState } from "react";
import { useNavigate } from "react-router";
import { signOut, type Account } from "./authApi";
import { ApiError } from "./http";

type Props = {
  account: Account | null;
  onAccountChange: (account: Account | null) => void;
};

export function AccountPage({ account, onAccountChange }: Props) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!account) return null;

  async function handleSignOut() {
    setBusy(true);
    setError(null);

    try {
      await signOut();
      onAccountChange(null);
      navigate("/auth/signin", { replace: true, state: { signedOut: true } });
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        onAccountChange(null);
        navigate("/auth/signin", { replace: true, state: { signedOut: true } });
      } else {
        setError("Could not sign out. Please try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="account-panel account-page" aria-labelledby="account-heading">
      <p className="eyebrow">Your account</p>
      <h1 id="account-heading">Account details</h1>
      <div className="account-details">
        <p><strong>Name</strong><span>{account.name}</span></p>
        <p><strong>Email</strong><span>{account.email}</span></p>
      </div>
      {error && <p className="account-message error-message" role="alert">{error}</p>}
      <button className="secondary-button" type="button" onClick={() => void handleSignOut()} disabled={busy}>
        {busy ? "Signing out..." : "Sign out"}
      </button>
    </section>
  );
}
