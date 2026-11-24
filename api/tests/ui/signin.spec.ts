import { expect, test } from "@playwright/test";
import { registerNewAccount } from "../helpers/auth.js";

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
    const myBookingsLink = page.getByRole("link", { name: "My Bookings" });
    await expect(myBookingsLink).toBeVisible();
    await myBookingsLink.click();
    await expect(page).toHaveURL("/bookings");
    await expect(page.getByRole("heading", { name: "My Bookings" })).toBeVisible();
    await expect(page.getByText("You have no bookings yet.")).toBeVisible();
  } finally {
    await apiContext.dispose();
  }
});
