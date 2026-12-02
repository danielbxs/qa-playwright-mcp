import { test, expect } from "./fixtures.js";
import { registerNewAccount } from "../helpers/auth.js";
import { pageSignIn } from "../helpers/ui.js";
import { createFutureSlot, formatSlotForUI, openSlot } from "../helpers/slots.js";

test("TC-08-02: customer recovers after a stale slot conflicts", async ({
  browser,
  apiContext,
}) => {
  // Creating separate A and B browser contexts and pages
  const contextA = await browser.newContext({ baseURL: "http://127.0.0.1:5173" });
  const contextB = await browser.newContext({ baseURL: "http://127.0.0.1:5173" });

  const pageA = await contextA.newPage();
  const pageB = await contextB.newPage();

  try {
    // Registering accounts A and B, signing in, and creating slots
    const { email: emailA, password: passwordA } = await registerNewAccount(apiContext);
    const { email: emailB, password: passwordB } = await registerNewAccount(apiContext);

    await pageSignIn(pageA, emailA, passwordA);
    await pageSignIn(pageB, emailB, passwordB);

    const staleSlot = createFutureSlot();
    const recoverySlot = createFutureSlot();

    // Selecting the stale slot on both pages before either customer books it
    const staleCardA = await openSlot(staleSlot, pageA);
    await expect(staleCardA).toBeVisible();
    const { date: staleSlotDisplayDate, time: staleSlotTime } =
      formatSlotForUI(staleSlot);
    await expect(staleCardA).toContainText(staleSlotTime);
    await expect(staleCardA.getByText("Available", { exact: true })).toBeVisible();
    await expect(staleCardA.getByRole("button", { name: "Book" })).toBeVisible();

    const staleCardB = await openSlot(staleSlot, pageB);
    await expect(staleCardB).toBeVisible();
    await expect(staleCardB).toContainText(staleSlotTime);
    await expect(staleCardB.getByText("Available", { exact: true })).toBeVisible();
    await expect(staleCardB.getByRole("button", { name: "Book" })).toBeVisible();

    // Booking stale slot with account A and ensuring it was successfully booked
    const staleBookingResponsePromise = pageA.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === "/api/bookings" &&
        response.request().method() === "POST",
    );
    await staleCardA.getByRole("button", { name: "Book" }).click();
    const staleBookingResponse = await staleBookingResponsePromise;
    const staleBooking = await staleBookingResponse.json();
    expect(staleBookingResponse.status()).toBe(201);
    const bookingNotice = pageA.locator(".booking-notice");
    await expect(bookingNotice).toBeVisible();
    await expect(bookingNotice).toHaveAttribute("role", "status");
    await expect(bookingNotice).toContainText("Appointment booked for");
    await expect(bookingNotice).toContainText(staleSlotDisplayDate);
    await expect(bookingNotice).toContainText(staleSlotTime);
    await expect(staleCardA).toContainText("Booked");

    // Checking account B's page still shows the unbooked stale card
    await expect(staleCardB.getByText("Available", { exact: true })).toBeVisible();
    await expect(staleCardB.getByRole("button", { name: "Book" })).toBeVisible();

    // Attempting to book stale card with account B
    const staleAttemptResponsePromise = pageB.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === "/api/bookings" &&
        response.request().method() === "POST",
    );
    await staleCardB.getByRole("button", { name: "Book" }).click();
    const staleAttemptResponse = await staleAttemptResponsePromise;
    expect(staleAttemptResponse.status()).toBe(409);
    const bookingError = pageB.locator(".booking-notice");
    await expect(bookingError).toBeVisible();
    await expect(bookingError).toHaveAttribute("role", "alert");
    await expect(bookingError).toHaveText("This slot has already been booked.");
    await expect(staleCardB.getByRole("button", { name: "Book" })).not.toBeVisible();
    await expect(staleCardB).toContainText("Booked");

    // Selecting another available slot without reloading account B's page
    const recoverySlotCard = await openSlot(recoverySlot, pageB, false);
    await expect(recoverySlotCard).toBeVisible();
    const { date: recoverySlotDisplayDate, time: recoverySlotTime } =
      formatSlotForUI(recoverySlot);
    await expect(recoverySlotCard).toContainText(recoverySlotTime);
    await expect(recoverySlotCard.getByText("Available", { exact: true })).toBeVisible();
    await expect(recoverySlotCard.getByRole("button", { name: "Book" })).toBeVisible();

    // Booking the recovery slot and checking the confirmation
    const recoveryBookingResponsePromise = pageB.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === "/api/bookings" &&
        response.request().method() === "POST",
    );
    await recoverySlotCard.getByRole("button", { name: "Book" }).click();
    const recoveryBookingResponse = await recoveryBookingResponsePromise;
    const recoveryBooking = await recoveryBookingResponse.json();
    expect(recoveryBookingResponse.status()).toBe(201);
    const recoveryNotice = pageB.locator(".booking-notice");
    await expect(recoveryNotice).toBeVisible();
    await expect(recoveryNotice).toHaveAttribute("role", "status");
    await expect(recoveryNotice).toContainText("Appointment booked for");
    await expect(recoveryNotice).toContainText(recoverySlotDisplayDate);
    await expect(recoveryNotice).toContainText(recoverySlotTime);
    await expect(recoverySlotCard).toContainText("Booked");

    // Checking each customer sees only their own booking
    // Account A
    await pageA.goto("/bookings");

    const staleBookingsList = pageA.locator(".my-bookings-list");
    const staleBookingsCount = staleBookingsList.locator(".my-booking-card");
    await expect(staleBookingsCount).toHaveCount(1);

    const staleBookingLink = pageA.getByRole("link", {
      name: `Appointment #${staleBooking.id}`,
    });
    await expect(staleBookingLink).toBeVisible();
    await expect(staleBookingLink).toHaveAttribute(
      "href",
      `/bookings/${staleBooking.id}`,
    );
    expect(staleBooking.slotId).toBe(staleSlot.id);

    const staleBookingStatus = pageA.locator(".booking-status");
    await expect(staleBookingStatus).toHaveText("Booked");

    // Account B
    await pageB.goto("/bookings");

    const recoveryBookingList = pageB.locator(".my-bookings-list");
    const recoveryBookingCount = recoveryBookingList.locator(".my-booking-card");
    await expect(recoveryBookingCount).toHaveCount(1);

    const recoveryBookingLink = pageB.getByRole("link", {
      name: `Appointment #${recoveryBooking.id}`,
    });
    await expect(recoveryBookingLink).toBeVisible();
    await expect(recoveryBookingLink).toHaveAttribute(
      "href",
      `/bookings/${recoveryBooking.id}`,
    );
    expect(recoveryBooking.slotId).toBe(recoverySlot.id);

    const recoveryBookingStatus = pageB.locator(".booking-status");
    await expect(recoveryBookingStatus).toHaveText("Booked");
  } finally {
    await contextA.close();
    await contextB.close();
  }
});
