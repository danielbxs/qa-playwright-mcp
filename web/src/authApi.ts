export type Account = { id: number; name: string; email: string };

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function readJson<T>(response: Response): Promise<T> {
  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const error =
      typeof body === "object" && body !== null && "error" in body
        ? String(body.error)
        : "The request could not be completed.";
    throw new ApiError(error, response.status);
  }

  return body as T;
}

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
