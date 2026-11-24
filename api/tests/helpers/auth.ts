import { expect, type APIRequestContext } from "@playwright/test";
import { randomUUID } from "node:crypto";

type Credentials = { name: string; email: string; password: string };

export function makeCredentials(): Credentials {
  return {
    name: "Test Name",
    email: `qa_${randomUUID()}@example.test`,
    password: `test-password123`,
  };
}

export async function registerNewAccount(
  request: APIRequestContext,
): Promise<Credentials> {
  const credentials = makeCredentials();

  const registrationResponse = await request.post("/auth/register", {
    data: credentials,
  });
  expect(registrationResponse.status()).toBe(201);

  return credentials;
}

export async function registerAndSignIn(
  request: APIRequestContext,
): Promise<Credentials> {
  const credentials = makeCredentials();

  const registrationResponse = await request.post("/auth/register", {
    data: credentials,
  });
  expect(registrationResponse.status()).toBe(201);

  const signInResponse = await request.post("/auth/signin", {
    data: { email: credentials.email, password: credentials.password },
  });
  expect(signInResponse.status()).toBe(200);

  return credentials;
}
