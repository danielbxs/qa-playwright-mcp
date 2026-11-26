import { test, expect } from "@playwright/test";
import { registerAndSignIn } from "../helpers/auth.js";
import { createActiveBooking } from "../helpers/bookings.js";
import { pageSignIn } from "../helpers/ui.js";

test("TC-11-01: Customer cancels a booking before the 24-hour cutoff", async ({
  page,
  playwright,
}) => {
  const apiContext = await playwright.request.newContext({
    baseURL: "http://127.0.0.1:3001",
  });

  try {
    // Preparing a signed-in account and active booking through the API
    const { email, password } = await registerAndSignIn(apiContext);
    const { slot, booking } = await createActiveBooking(apiContext);

    // Signing in through the browser and opening My Bookings
    await pageSignIn(page, email, password);
    await page.goto("/bookings");

    // Checking the owned booking can be cancelled
    const bookingCard = page.getByTestId(`booking-${booking.id}`);
    await expect(bookingCard.locator(".booking-status")).toHaveText("Booked");
    const cancelBookingButton = bookingCard.getByRole("button", {
      name: "Cancel booking",
    });
    await expect(cancelBookingButton).toBeVisible();
    await expect(cancelBookingButton).toBeEnabled();

    // Opening the cancellation confirmation
    await cancelBookingButton.click();
    const confirmCancellationButton = bookingCard.getByRole("button", {
      name: "Confirm cancellation",
    });
    await expect(confirmCancellationButton).toBeVisible();
    await expect(confirmCancellationButton).toBeEnabled();

    // Confirming cancellation and checking the API response
    const cancelBookingResponsePromise = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === `/api/bookings/${booking.id}/cancel` &&
        response.request().method() === "POST",
    );
    await confirmCancellationButton.click();
    const cancelBookingResponse = await cancelBookingResponsePromise;
    expect(cancelBookingResponse.status()).toBe(200);

    // Checking the success notice and cancelled response data
    const bookingNotice = page.locator(".booking-notice");
    await expect(bookingNotice).toBeVisible();
    await expect(bookingNotice).toHaveText("Your booking has been cancelled.");
    await expect(bookingNotice).toHaveAttribute("role", "status");
    const cancelledBooking = await cancelBookingResponse.json();
    expect(cancelledBooking.status).toBe("cancelled");
    expect(cancelledBooking.canCancel).toBe(false);

    // Ensuring card displays cancelled status
    await expect(bookingCard.locator(".booking-status")).toHaveText("Cancelled");

    // Checking the released slot is available to book again
    await page.goto("/");
    const dateField = page.getByLabel("Date");
    const slotDate = slot.startsAtUtc.slice(0, 10);
    await dateField.fill(slotDate);

    const slotCard = page.getByTestId(`slot-${slot.id}`);
    await expect(slotCard).toBeVisible();
    await expect(slotCard.locator(".slot-status")).toHaveText("Available");
    const bookSlotButton = slotCard.getByRole("button", { name: "Book" });
    await expect(bookSlotButton).toBeVisible();
    await expect(bookSlotButton).toBeEnabled();
  } finally {
    await apiContext.dispose();
  }
});
