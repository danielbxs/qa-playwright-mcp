import { expect, test } from "@playwright/test";
import { registerAndSignIn } from "../helpers/auth.js";
import { createActiveBooking } from "../helpers/bookings.js";

test("TC-06-02: signed-out customer cannot revisit bookings", async ({
  page,
  playwright,
}) => {
  const apiContext = await playwright.request.newContext({
    baseURL: "http://127.0.0.1:3001",
  });

  try {
    // Registering, signing in, and creating an active booking
    const { email, password } = await registerAndSignIn(apiContext);
    const { bookingDetails } = await createActiveBooking(apiContext);

    // Navigating to sign in and filling inputs
    await page.goto("/auth/signin");
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);

    // Waiting for API response and asserting success
    const signInResponsePromise = page.waitForResponse("/api/auth/signin");
    await page.getByRole("button", { name: "Sign in" }).click();
    const response = await signInResponsePromise;
    expect(response.status()).toBe(200);

    // Navigating to My Bookings, ensuring correct booking link is available
    const myBookingsLink = page
      .getByRole("navigation")
      .getByRole("link", { name: "My Bookings" });
    await expect(myBookingsLink).toBeVisible();
    const myBookingsResponsePromise = page.waitForResponse("/api/bookings");
    await myBookingsLink.click();
    const myBookingsResponse = await myBookingsResponsePromise;
    expect(myBookingsResponse.status()).toBe(200);
    const bookingLink = page.getByRole("link", {
      name: `Appointment #${bookingDetails.id}`,
    });
    await expect(bookingLink).toHaveAttribute("href", `/bookings/${bookingDetails.id}`);
    await expect(bookingLink).toBeVisible();
    const bookingCard = page.getByRole("listitem").filter({ has: bookingLink });
    await expect(bookingCard.getByText("Booked", { exact: true })).toBeVisible();

    // Navigating to account page, and signing out
    const accountLink = page.getByRole("link", { name: "Account" });
    await expect(accountLink).toBeVisible();
    await accountLink.click();
    const signOutButton = page.getByRole("button", { name: "Sign out" });
    await expect(signOutButton).toBeVisible();
    await expect(signOutButton).toBeEnabled();
    const signOutResponsePromise = page.waitForResponse("/api/auth/signout");
    await signOutButton.click();
    const signOutResponse = await signOutResponsePromise;
    expect(signOutResponse.status()).toBe(200);
    await expect(page).toHaveURL("/auth/signin");
    await expect(page.getByText("You have signed out.")).toBeVisible();

    // Navigating back and ensuring my bookings requires sign in
    await page.goBack();
    await expect(page).toHaveURL("/bookings");
    await expect(page.getByRole("heading", { name: "Sign in required" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "My Bookings" })).not.toBeVisible();
    const unauthenticatedSignInLink = page
      .locator(".account-panel")
      .getByRole("link", { name: "Sign in" });
    await expect(unauthenticatedSignInLink).toBeVisible();
    await expect(unauthenticatedSignInLink).toHaveAttribute("href", "/auth/signin");
    await expect(bookingLink).not.toBeVisible();

    // Navigating directly and ensuring my bookings requires sign in
    await page.goto(`/bookings/${bookingDetails.id}`);
    await expect(page).toHaveURL(`/bookings/${bookingDetails.id}`);
    await expect(page.getByRole("heading", { name: "Sign in required" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Booking details" })).not.toBeVisible();
    await expect(unauthenticatedSignInLink).toBeVisible();
    await expect(unauthenticatedSignInLink).toHaveAttribute("href", "/auth/signin");
    await expect(bookingLink).not.toBeVisible();
  } finally {
    await apiContext.dispose();
  }
});
