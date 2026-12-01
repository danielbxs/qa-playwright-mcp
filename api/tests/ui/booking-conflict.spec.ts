import { test, expect } from "@playwright/test";
import { registerNewAccount } from "../helpers/auth.js";
import { pageSignIn } from "../helpers/ui.js";
import { createFutureSlot } from "../helpers/slots.js";

test("TC-08-02: customer recovers after a stale slot conflicts", async ({
  browser,
  playwright,
}) => {
  // Creating setup context, A and B browser contexts and new pages
  const setupContext = await playwright.request.newContext({
    baseURL: "http://127.0.0.1:3001",
  });

  const contextA = await browser.newContext({ baseURL: "http://127.0.0.1:5173" });
  const contextB = await browser.newContext({ baseURL: "http://127.0.0.1:5173" });

  const pageA = await contextA.newPage();
  const pageB = await contextB.newPage();

  try {
    // Registering accounts A and B, signing in, and creating slots
    const { email: emailA, password: passwordA } = await registerNewAccount(setupContext);
    const { email: emailB, password: passwordB } = await registerNewAccount(setupContext);

    await pageSignIn(pageA, emailA, passwordA);
    await pageSignIn(pageB, emailB, passwordB);

    const staleSlot = createFutureSlot();
    const recoverySlot = createFutureSlot();

    // Checking if stale slot is available on both pages
    const staleSlotDate = staleSlot.startsAtUtc.slice(0, 10);
    const slotDateFormatter = new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "UTC",
    });

    const staleSlotTime = slotDateFormatter.format(new Date(staleSlot.startsAtUtc));
    const staleSlotDisplayDate = new Intl.DateTimeFormat("en-US", {
      dateStyle: "medium",
      timeZone: "UTC",
    }).format(new Date(staleSlot.startsAtUtc));

    await pageA.goto("/");
    await pageA.getByLabel("Date").fill(staleSlotDate);

    const staleCardA = pageA.getByTestId(`slot-${staleSlot.id}`);
    await expect(staleCardA).toBeVisible();
    await expect(staleCardA).toContainText(staleSlotTime);
    await expect(staleCardA.getByText("Available", { exact: true })).toBeVisible();
    await expect(staleCardA.getByRole("button", { name: "Book" })).toBeVisible();

    await pageB.goto("/");
    await pageB.getByLabel("Date").fill(staleSlotDate);

    const staleCardB = pageB.getByTestId(`slot-${staleSlot.id}`);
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

    // Booking recovery slot with account B and ensuring it was booked successfully
    const recoverySlotDate = recoverySlot.startsAtUtc.slice(0, 10);
    const recoverySlotTime = slotDateFormatter.format(new Date(recoverySlot.startsAtUtc));
    const recoverySlotDisplayDate = new Intl.DateTimeFormat("en-US", {
      dateStyle: "medium",
      timeZone: "UTC",
    }).format(new Date(recoverySlot.startsAtUtc));
    await pageB.getByLabel("Date").fill(recoverySlotDate);
    const recoverySlotCard = pageB.getByTestId(`slot-${recoverySlot.id}`);
    await expect(recoverySlotCard).toBeVisible();
    await expect(recoverySlotCard).toContainText(recoverySlotTime);
    await expect(recoverySlotCard.getByText("Available", { exact: true })).toBeVisible();
    await expect(recoverySlotCard.getByRole("button", { name: "Book" })).toBeVisible();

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

    // Checking both accounts booking pages and ensuring the bookings were successfully booked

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
    await setupContext.dispose();
    await contextA.close();
    await contextB.close();
  }
});
