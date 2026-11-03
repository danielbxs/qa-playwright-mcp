export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function readJson<T>(response: Response): Promise<T> {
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
