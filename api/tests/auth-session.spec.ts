import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";

test("registration requires sign-in to start a session", async ({ request }) => {
  const credentials = {
    name: "Test Customer",
    email: `qa_${randomUUID()}@example.test`,
    password: `test-password123`,
  };

  const registrationResponse = await request.post("/auth/register", {
    data: credentials,
  });
  expect(registrationResponse.status()).toBe(201);

  const noSessionResponse = await request.get("/auth/me");
  expect(noSessionResponse.status()).toBe(401);

  const signInResponse = await request.post("/auth/signin", {
    data: { email: credentials.email, password: credentials.password },
  });
  expect(signInResponse.status()).toBe(200);

  const sessionResponse = await request.get("/auth/me");
  expect(sessionResponse.status()).toBe(200);
  const { account } = await sessionResponse.json();
  const registeredAccount = await registrationResponse.json();
  expect(account).toEqual(registeredAccount);

  const bookingsResponse = await request.get("/bookings");
  expect(bookingsResponse.status()).toBe(200);
  const { bookings } = await bookingsResponse.json();
  expect(bookings).toEqual([]);
});
