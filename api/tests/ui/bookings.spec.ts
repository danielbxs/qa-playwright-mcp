import { test, expect } from "./fixtures.js";
import { registerNewAccount } from "../helpers/auth.js";
import { createFutureSlot, formatSlotForUI, openSlot } from "../helpers/slots.js";
import { pageSignIn } from "../helpers/ui.js";

test("TC-07-01: Customer can book an available slot", async ({ page, apiContext }) => {
  // Preparing a new account and available future slot
  const { email, password } = await registerNewAccount(apiContext);
  const slot = createFutureSlot();

  // Signing in through the browser
  await pageSignIn(page, email, password);

  // Selecting the slot date and checking it is available to book
  const slotCard = await openSlot(slot, page);
  const { date: bookingDate, time: slotTime } = formatSlotForUI(slot);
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
});
