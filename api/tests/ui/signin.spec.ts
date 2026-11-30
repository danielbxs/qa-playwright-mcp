import { expect, test } from "@playwright/test";
import { makeCredentials, registerNewAccount } from "../helpers/auth.js";
import { pageSignIn } from "../helpers/ui.js";

test("TC-04-01: sign in can view my bookings", async ({ page, playwright }) => {
  const apiContext = await playwright.request.newContext({
    baseURL: "http://127.0.0.1:3001",
  });

  try {
    // Registering new account
    const { email, password } = await registerNewAccount(apiContext);

    // Navigate to sign in and filling inputs
    await page.goto("/auth/signin");
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);

    // Waiting for API response and asserting success
    const responsePromise = page.waitForResponse("/api/auth/signin");
    await page.getByRole("button", { name: "Sign in" }).click();
    const response = await responsePromise;
    expect(response.status()).toBe(200);

    // Ensuring redirection to home page after sign in
    await expect(page).toHaveURL("/");

    // Navigating to My Bookings and asserting page elements
    const myBookingsLink = page.getByRole("link", { name: "My Bookings", exact: true });
    await expect(myBookingsLink).toBeVisible();
    await myBookingsLink.click();
    await expect(page).toHaveURL("/bookings");
    await expect(page.getByRole("heading", { name: "My Bookings" })).toBeVisible();
    await expect(page.getByText("You have no bookings yet.")).toBeVisible();
  } finally {
    await apiContext.dispose();
  }
});

const invalidCredentials = [
  { label: "Wrong password", overrides: "password" },
  { label: "Unknown email", overrides: "email" },
];

for (const credential of invalidCredentials) {
  test(`TC-05-01: Sign in rejects incorrect credentials: ${credential.label}`, async ({
    page,
    playwright,
  }) => {
    const apiContext = await playwright.request.newContext({
      baseURL: "http://127.0.0.1:3001",
    });
    try {
      // Creating an account without signing in the browser
      const originalCredentials = await registerNewAccount(apiContext);

      // Preparing one incorrect credential for this test run
      const signInCredentials = {
        email:
          credential.overrides === "email"
            ? makeCredentials().email
            : originalCredentials.email,
        password:
          credential.overrides === "password"
            ? "wrong-password123"
            : originalCredentials.password,
      };

      // Checking the API returns the same error for either failure
      const wrongCredentialResponse = await pageSignIn(
        page,
        signInCredentials.email,
        signInCredentials.password,
        401,
      );
      expect(await wrongCredentialResponse.json()).toEqual({
        error: "Incorrect email or password.",
      });

      // Checking the form explains the failure and stays signed out
      const formNotice = page.locator(".form-error");
      await expect(formNotice).toBeVisible();
      await expect(formNotice).toHaveText("Incorrect email or password.");
      await expect(formNotice).toHaveAttribute("role", "alert");
      await expect(page).toHaveURL("/auth/signin");
      await expect(page.getByRole("link", { name: "My Bookings", exact: true })).not.toBeVisible();

      // Checking protected API routes still reject the browser session
      const noSessionResponse = await page.request.get("/api/auth/me");
      expect(noSessionResponse.status()).toBe(401);

      const notSignedInResponse = await page.request.get("/api/bookings");
      expect(notSignedInResponse.status()).toBe(401);
      expect(await notSignedInResponse.json()).toEqual({
        error: "Sign in to view your bookings.",
      });

      // Checking My Bookings shows the sign-in requirement
      await page.goto("/bookings");
      await expect(page.getByRole("heading", { name: "Sign in required" })).toBeVisible();
      const signInRequiredLink = page
        .locator(".account-panel")
        .getByRole("link", { name: "Sign in" });
      await expect(signInRequiredLink).toBeVisible();
      await expect(signInRequiredLink).toHaveAttribute("href", "/auth/signin");
    } finally {
      await apiContext.dispose();
    }
  });
}
