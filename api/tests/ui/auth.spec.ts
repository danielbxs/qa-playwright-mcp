import { test, expect } from "@playwright/test";
import { makeCredentials, registerNewAccount } from "../helpers/auth.js";
import { pageRegister } from "../helpers/ui.js";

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
  await expect(page.getByRole("link", { name: "My Bookings", exact: true })).toBeVisible();
});

const invalidCases = [
  {
    id: "TC-03-01",
    label: "name with numbers",
    overrides: { name: "Test Name123" },
    field: "name",
    message: "Name can contain letters and spaces only.",
  },
  {
    id: "TC-03-02",
    label: "empty name",
    overrides: { name: "" },
    field: "name",
    message: "Name is required.",
  },
  {
    id: "TC-03-02",
    label: "empty email",
    overrides: { email: "" },
    field: "email",
    message: "Enter a valid email address.",
  },
  {
    id: "TC-03-02",
    label: "malformed email",
    overrides: { email: "invalid-email" },
    field: "email",
    message: "Enter a valid email address.",
  },
  {
    id: "TC-03-02",
    label: "empty password",
    overrides: { password: "" },
    field: "password",
    message: "Password must be 8 to 128 characters.",
  },
  {
    id: "TC-03-02",
    label: "short password",
    overrides: { password: "passw0r" },
    field: "password",
    message: "Password must be 8 to 128 characters.",
  },
  {
    id: "TC-03-02",
    label: "long password",
    overrides: { password: "a".repeat(129) },
    field: "password",
    message: "Password must be 8 to 128 characters.",
  },
  {
    id: "TC-03-02",
    label: "all-space password",
    overrides: { password: " ".repeat(8) },
    field: "password",
    message: "Password must contain a non-space character.",
  },
];

for (const entry of invalidCases) {
  test(`${entry.id} (${entry.label}): registration rejects invalid input`, async ({
    page,
  }) => {
    // Creating one invalid field and submitting the registration form
    const { name, email, password } = { ...makeCredentials(), ...entry.overrides };

    const registrationResponse = await pageRegister(page, name, email, password, 400);
    expect(await registrationResponse.json()).toEqual({
      error: entry.message,
      field: entry.field,
    });

    // Checking the error appears beside the affected field
    const formattedFieldName = entry.field[0].toUpperCase() + entry.field.slice(1);
    const validatedField = page.getByLabel(formattedFieldName);
    await expect(validatedField).toHaveAttribute("aria-invalid", "true");
    await expect(validatedField).toHaveAttribute(
      "aria-describedby",
      `${entry.field}-error`,
    );
    const fieldErrorNotice = page.locator(`#${entry.field}-error`);
    await expect(fieldErrorNotice).toBeVisible();
    await expect(fieldErrorNotice).toHaveAttribute("role", "alert");
    await expect(fieldErrorNotice).toHaveText(entry.message);

    // Checking registration did not navigate or create a session
    await expect(page).toHaveURL("/auth/register");

    const noSessionResponse = await page.request.get("/api/auth/me");
    expect(noSessionResponse.status()).toBe(401);

    if (entry.field === "name") {
      // Checking the rejected credentials cannot sign in
      const signInAttemptResponse = await page.request.post("/api/auth/signin", {
        data: { email, password },
      });
      expect(signInAttemptResponse.status()).toBe(401);
    }
  });
}

test("TC-03-03: Registration rejects an email already in use", async ({
  page,
  playwright,
}) => {
  // Preparing the original account in a separate request context
  const apiContext = await playwright.request.newContext({
    baseURL: "http://127.0.0.1:3001",
  });

  try {
    const originalAccount = await registerNewAccount(apiContext);
    const attemptedName = "Other Name";
    const attemptedPassword = "different-password123";

    // Attempting to register the existing email through the browser
    const attemptedRegistrationResponse = await pageRegister(
      page,
      attemptedName,
      originalAccount.email,
      attemptedPassword,
      409,
    );
    expect(await attemptedRegistrationResponse.json()).toEqual({
      field: "email",
      error: "Email address is already in use.",
    });

    // Checking the email error appears and registration stays open
    const emailField = page.getByLabel("Email");
    await expect(emailField).toHaveAttribute("aria-invalid", "true");
    await expect(emailField).toHaveAttribute("aria-describedby", "email-error");
    const emailNotice = page.locator("#email-error");
    await expect(emailNotice).toBeVisible();
    await expect(emailNotice).toHaveText("Email address is already in use.");
    await expect(emailNotice).toHaveAttribute("role", "alert");
    await expect(page).toHaveURL("/auth/register");

    // Checking the rejected attempt did not sign in the browser
    const notSignedCheck = await page.request.get("/api/auth/me");
    expect(notSignedCheck.status()).toBe(401);

    // Checking the attempted password did not replace the original
    const wrongPasswordSignInCheck = await apiContext.post("/auth/signin", {
      data: { email: originalAccount.email, password: attemptedPassword },
    });
    expect(wrongPasswordSignInCheck.status()).toBe(401);
    expect(await wrongPasswordSignInCheck.json()).toEqual({
      error: "Incorrect email or password.",
    });

    // Checking the original credentials still sign in successfully
    const successfulSignInCheck = await apiContext.post("/auth/signin", {
      data: { email: originalAccount.email, password: originalAccount.password },
    });
    expect(successfulSignInCheck.status()).toBe(200);
    expect((await successfulSignInCheck.json()).account.email).toBe(
      originalAccount.email,
    );
  } finally {
    await apiContext.dispose();
  }
});
