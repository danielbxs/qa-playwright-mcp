import { readJson } from "./http";

export type Account = { id: number; name: string; email: string };

export async function getCurrentAccount(signal: AbortSignal): Promise<Account | null> {
  const response = await fetch("/api/auth/me", { credentials: "same-origin", signal });

  if (response.status === 401) return null;
  const body = await readJson<{ account: Account }>(response);
  return body.account;
}

export async function registerAccount(name: string, email: string, password: string) {
  const response = await fetch("/api/auth/register", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password }),
  });
  return readJson<Account>(response);
}

export async function signIn(email: string, password: string) {
  const response = await fetch("/api/auth/signin", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const body = await readJson<{ account: Account }>(response);
  return body.account;
}

export async function signOut(): Promise<void> {
  const response = await fetch("/api/auth/signout", {
    method: "POST",
    credentials: "same-origin",
  });
  await readJson<{ message: string }>(response);
}
