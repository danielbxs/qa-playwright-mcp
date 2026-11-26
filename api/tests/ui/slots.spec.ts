import { test, expect } from "@playwright/test";
import { createFutureSlot } from "../helpers/slots.js";
import { registerAndSignIn } from "../helpers/auth.js";
import { createActiveBooking } from "../helpers/bookings.js";

test("TC-01-01: visitor sees an available slot", async ({ page }) => {
  // Creating slot
  const slot = createFutureSlot();
  const slotDate = slot.startsAtUtc.slice(0, 10);
  const slotTime = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(slot.startsAtUtc));

  // Navigating to home page and setting date to slot date
  await page.goto("/");
  const dateField = page.getByLabel("Date");
  await dateField.fill(slotDate);
  await expect(dateField).toHaveValue(slotDate);

  // Ensuring slot is visible and contains the correct information
  const slotCard = page.getByTestId(`slot-${slot.id}`);
  await expect(slotCard).toBeVisible();
  await expect(slotCard.locator(".slot-time")).toHaveText(slotTime);
  await expect(slotCard.locator(".slot-status")).toHaveText("Available");
  await expect(page.locator(".timezone-label")).toHaveText("Time zone: UTC");
});

test("TC-01-02: visitor sees a booked slot", async ({ page, playwright }) => {
  const setupContext = await playwright.request.newContext({
    baseURL: "http://127.0.0.1:3001",
  });

  try {
    // Registering, signing in, and creating an active booking
    await registerAndSignIn(setupContext);
    const { slot } = await createActiveBooking(setupContext);
    const slotDate = slot.startsAtUtc.slice(0, 10);
    const slotTime = new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "UTC",
    }).format(new Date(slot.startsAtUtc));

    // Navigating to the home page and inserting the slot date into the date input
    await page.goto("/");
    const dateField = page.getByLabel("Date");
    await dateField.fill(slotDate);
    await expect(dateField).toHaveValue(slotDate);

    // Ensuring the slot is visible and contains the correct information
    const slotCard = page.getByTestId(`slot-${slot.id}`);
    await expect(slotCard).toBeVisible();
    await expect(slotCard.locator(".slot-time")).toHaveText(slotTime);
    await expect(slotCard.locator(".slot-status")).toHaveText("Booked");
    await expect(page.locator(".timezone-label")).toHaveText("Time zone: UTC");
  } finally {
    await setupContext.dispose();
  }
});
