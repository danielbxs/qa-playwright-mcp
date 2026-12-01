import { test, expect } from "@playwright/test";
import { makeCredentials, registerAndSignIn } from "./helpers/auth.js";

test("TC-02-01: registration creates an account without starting a session", async ({ request }) => {
  // Creating an account with valid registration details
  const credentials = makeCredentials();

  const registrationResponse = await request.post("/auth/register", {
    data: credentials,
  });
  expect(registrationResponse.status()).toBe(201);

  // Checking that registration did not start a session
  const noSessionResponse = await request.get("/auth/me");
  expect(noSessionResponse.status()).toBe(401);

  // Signing in with the new account
  const signInResponse = await request.post("/auth/signin", {
    data: { email: credentials.email, password: credentials.password },
  });
  expect(signInResponse.status()).toBe(200);

  // Checking that the session belongs to the registered account
  const sessionResponse = await request.get("/auth/me");
  expect(sessionResponse.status()).toBe(200);
  const { account } = await sessionResponse.json();
  const registeredAccount = await registrationResponse.json();
  expect(account).toEqual(registeredAccount);

  // Checking that the signed-in account can view its empty bookings list
  const bookingsResponse = await request.get("/bookings");
  expect(bookingsResponse.status()).toBe(200);
  const { bookings } = await bookingsResponse.json();
  expect(bookings).toEqual([]);
});

test("TC-06-01: sign out invalidates the current session", async ({
  request,
  playwright,
}, testInfo) => {
  // Signing in and copying the session into a second request context
  await registerAndSignIn(request);

  const oldSession = await request.storageState();
  const oldSessionContext = await playwright.request.newContext({
    baseURL: testInfo.project.use.baseURL,
    storageState: oldSession,
  });

  try {
    // Checking that the copied session can access bookings before sign-out
    const beforeSignOut = await oldSessionContext.get("/bookings");
    expect(beforeSignOut.status()).toBe(200);

    // Signing out from the original context
    const signOutResponse = await request.post("/auth/signout");
    expect(signOutResponse.status()).toBe(200);

    // Checking that neither the original nor the copied session can access bookings
    const originalAfterSignOut = await request.get("/bookings");
    expect(originalAfterSignOut.status()).toBe(401);

    const oldSessionAfterSignOut = await oldSessionContext.get("/bookings");
    expect(oldSessionAfterSignOut.status()).toBe(401);
  } finally {
    await oldSessionContext.dispose();
  }
});

test("TC-API-07: malformed sign-in details are rejected", async ({ request }) => {
  // Checking that an invalid email is rejected before authentication
  const invalidEmailResponse = await request.post("/auth/signin", {
    data: { email: "not-an-email", password: "valid-password123" },
  });
  expect(invalidEmailResponse.status()).toBe(400);
  expect(await invalidEmailResponse.json()).toEqual({
    error: "Enter a valid email address.",
    field: "email",
  });

  // Checking that a missing password receives a field error
  const missingPasswordResponse = await request.post("/auth/signin", {
    data: { email: "person@example.test" },
  });
  expect(missingPasswordResponse.status()).toBe(400);
  expect(await missingPasswordResponse.json()).toEqual({
    error: "Password is required.",
    field: "password",
  });

  // Checking that neither rejected request created a session
  const noSessionResponse = await request.get("/auth/me");
  expect(noSessionResponse.status()).toBe(401);
  expect(await noSessionResponse.json()).toEqual({ error: "No valid session." });
});

test("TC-API-08: sign-out requires a valid session", async ({ request }) => {
  // Attempting to sign out without a session
  const signOutResponse = await request.post("/auth/signout");
  expect(signOutResponse.status()).toBe(401);
  expect(await signOutResponse.json()).toEqual({ error: "No valid session." });

  // Checking that the request context remains signed out
  const noSessionResponse = await request.get("/auth/me");
  expect(noSessionResponse.status()).toBe(401);
  expect(await noSessionResponse.json()).toEqual({ error: "No valid session." });
});
