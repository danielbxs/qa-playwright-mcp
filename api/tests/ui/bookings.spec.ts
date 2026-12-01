import { test, expect } from "@playwright/test";
import { registerNewAccount } from "../helpers/auth.js";
import { createFutureSlot } from "../helpers/slots.js";
import { pageSignIn } from "../helpers/ui.js";

test("TC-07-01: Customer can book an available slot", async ({ page, playwright }) => {
  const apiContext = await playwright.request.newContext({
    baseURL: "http://127.0.0.1:3001",
  });
  try {
    // Preparing a new account and available future slot
    const { email, password } = await registerNewAccount(apiContext);
    const slot = createFutureSlot();

    // Signing in through the browser and selecting the slot date
    await pageSignIn(page, email, password);
    await page.goto("/");

    const slotDate = slot.startsAtUtc.slice(0, 10);
    const dateField = page.getByLabel("Date");
    await dateField.fill(slotDate);
    await expect(dateField).toHaveValue(slotDate);

    // Checking the selected slot is available to book
    const slotCard = page.getByTestId(`slot-${slot.id}`);
    const slotTime = new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "UTC",
    }).format(new Date(slot.startsAtUtc));
    const bookingDate = new Intl.DateTimeFormat("en-US", {
      dateStyle: "medium",
      timeZone: "UTC",
    }).format(new Date(slot.startsAtUtc));

    await expect(slotCard.locator(".slot-time")).toHaveText(slotTime);
    const slotStatus = slotCard.locator(".slot-status");
    await expect(slotStatus).toHaveText("Available");
    const bookSlotButton = slotCard.getByRole("button", { name: "Book" });
    await expect(bookSlotButton).toBeVisible();
    await expect(bookSlotButton).toBeEnabled();

    // Booking the slot and checking the successful response
    const bookSlotResponsePromise = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === "/api/bookings" &&
        response.request().method() === "POST",
    );
    await bookSlotButton.click();
    const bookSlotResponse = await bookSlotResponsePromise;

    expect(bookSlotResponse.status()).toBe(201);
    const booking = await bookSlotResponse.json();
    expect(booking.slotId).toBe(slot.id);

    // Checking the confirmation and updated slot availability
    const bookingNotice = page.locator(".booking-notice");
    await expect(bookingNotice).toBeVisible();
    await expect(bookingNotice).toHaveAttribute("role", "status");

    await expect(bookingNotice).toContainText(slotTime);
    await expect(bookingNotice).toContainText(bookingDate);
    const bookingNoticeLink = bookingNotice.getByRole("link", {
      name: /See your bookings/,
    });
    await expect(bookingNoticeLink).toBeVisible();
    await expect(bookingNoticeLink).toHaveAttribute("href", "/bookings");

    await expect(slotStatus).toHaveText("Booked");
    await expect(bookSlotButton).not.toBeVisible();

    // Following the confirmation link and checking My Bookings
    await bookingNoticeLink.click();
    const bookingCard = page.getByTestId(`booking-${booking.id}`);
    const bookingTimestamp = bookingCard.locator(".booking-appointment");
    await expect(bookingTimestamp).toContainText(bookingDate);
    await expect(bookingTimestamp).toContainText(slotTime);
    const bookingStatus = bookingCard.locator(".booking-status");
    await expect(bookingStatus).toBeVisible();
    await expect(bookingStatus).toHaveText("Booked");
  } finally {
    await apiContext.dispose();
  }
});
