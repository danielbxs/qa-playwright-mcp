import { test, expect } from "@playwright/test";
import { createFutureSlot } from "../helpers/slots.js";

test("TC-01-01: visitor sees an available slot", async ({ page }) => {
  const slot = createFutureSlot();
  const slotDate = slot.startsAtUtc.slice(0, 10);
  const slotTime = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(slot.startsAtUtc));

  await page.goto("/");
  const dateField = page.getByLabel("Date");
  await dateField.fill(slotDate);
  await expect(dateField).toHaveValue(slotDate);

  const slotCard = page.getByTestId(`slot-${slot.id}`);

  await expect(slotCard).toBeVisible();
  await expect(slotCard.locator(".slot-time")).toHaveText(slotTime);
  await expect(slotCard.locator(".slot-status")).toHaveText("Available");

  await expect(page.locator(".timezone-label")).toHaveText("Time zone: UTC");
});
