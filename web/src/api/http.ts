export class ApiError extends Error {
  status: number;
  field: string | null;

  constructor(message: string, status: number, field: string | null = null) {
    super(message);
    this.status = status;
    this.field = field;
  }
}

export async function readJson<T>(response: Response): Promise<T> {
  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const error =
      typeof body === "object" && body !== null && "error" in body
        ? String(body.error)
        : "The request could not be completed.";
    const field =
      typeof body === "object" && body !== null && "field" in body &&
      typeof body.field === "string"
        ? body.field
        : null;
    throw new ApiError(error, response.status, field);
  }

  return body as T;
}
