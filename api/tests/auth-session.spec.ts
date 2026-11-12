import { test, expect } from "@playwright/test";
import { makeCredentials, registerAndSignIn } from "./helpers/auth.js";

test("registration requires sign-in to start a session", async ({ request }) => {
  const credentials = makeCredentials();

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

test("sign out successfully invalidates the session", async ({
  request,
  playwright,
}, testInfo) => {
  await registerAndSignIn(request);

  const oldSession = await request.storageState();
  const oldSessionContext = await playwright.request.newContext({
    baseURL: testInfo.project.use.baseURL,
    storageState: oldSession,
  });

  try {
    const beforeSignOut = await oldSessionContext.get("/bookings");
    expect(beforeSignOut.status()).toBe(200);

    const signOutResponse = await request.post("/auth/signout");
    expect(signOutResponse.status()).toBe(200);

    const originalAfterSignOut = await request.get("/bookings");
    expect(originalAfterSignOut.status()).toBe(401);

    const oldSessionAfterSignOut = await oldSessionContext.get("/bookings");
    expect(oldSessionAfterSignOut.status()).toBe(401);
  } finally {
    await oldSessionContext.dispose();
  }
});
