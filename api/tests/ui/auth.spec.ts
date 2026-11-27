import { test, expect } from "@playwright/test";
import { makeCredentials } from "../helpers/auth.js";

test("TC-02-02: Customer registers through the UI without being signed in", async ({
  page,
}) => {
  // Creating unique credentials and completing the registration form
  const { name, email, password } = makeCredentials();

  await page.goto("/auth/register");
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);

  // Submitting registration and checking the account response
  const registerResponsePromise = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === "/api/auth/register" &&
      response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Create account" }).click();
  const registerResponse = await registerResponsePromise;
  expect(registerResponse.status()).toBe(201);
  const { id, name: accountName, email: accountEmail } = await registerResponse.json();
  expect(Number.isSafeInteger(id)).toBe(true);
  expect(id).toBeGreaterThan(0);
  expect(accountName).toBe(name);
  expect(accountEmail).toBe(email);

  // Checking the sign-in page confirms registration and keeps the email
  await expect(page).toHaveURL("/auth/signin");
  const registrationNotice = page.locator(".account-message");
  await expect(registrationNotice).toBeVisible();
  await expect(registrationNotice).toHaveText("Account created. Sign in to continue.");
  await expect(registrationNotice).toHaveAttribute("role", "status");
  await expect(page.getByLabel("Email")).toHaveValue(accountEmail);

  // Checking registration did not create a browser session
  const notSignedCheck = await page.request.get("/api/auth/me");
  expect(notSignedCheck.status()).toBe(401);

  // Signing in with the newly registered credentials
  await page.getByLabel("Password").fill(password);
  const signInResponsePromise = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === "/api/auth/signin" &&
      response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Sign in" }).click();
  const signInResponse = await signInResponsePromise;
  expect(signInResponse.status()).toBe(200);

  // Checking the signed-in customer can reach My Bookings
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("link", { name: "My Bookings" })).toBeVisible();
});
