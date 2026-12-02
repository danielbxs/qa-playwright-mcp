import { test, expect } from "./fixtures.js";
import { createFutureSlot, formatSlotForUI, openSlot } from "../helpers/slots.js";
import { registerAndSignIn } from "../helpers/auth.js";
import { createActiveBooking } from "../helpers/bookings.js";

test("TC-01-01: visitor sees an available slot", async ({ page }) => {
  // Creating an available future slot
  const slot = createFutureSlot();

  // Selecting the slot date and checking its displayed details
  const slotCard = await openSlot(slot, page);
  await expect(slotCard).toBeVisible();
  const { time: slotTime } = formatSlotForUI(slot);
  await expect(slotCard.locator(".slot-time")).toHaveText(slotTime);
  await expect(slotCard.locator(".slot-status")).toHaveText("Available");
  await expect(page.locator(".timezone-label")).toHaveText("Time zone: UTC");
});

test("TC-01-02: visitor sees a booked slot", async ({ page, apiContext }) => {
  // Registering, signing in, and creating an active booking
  await registerAndSignIn(apiContext);
  const { slot } = await createActiveBooking(apiContext);

  // Selecting the slot date and checking its booked status
  const slotCard = await openSlot(slot, page);
  await expect(slotCard).toBeVisible();
  const { time: slotTime } = formatSlotForUI(slot);
  await expect(slotCard.locator(".slot-time")).toHaveText(slotTime);
  await expect(slotCard.locator(".slot-status")).toHaveText("Booked");
  await expect(page.locator(".timezone-label")).toHaveText("Time zone: UTC");
});
