import { test, expect } from "./fixtures.js";
import { registerAndSignIn } from "../helpers/auth.js";
import { createActiveBooking } from "../helpers/bookings.js";
import { createFutureSlot, formatSlotForUI, moveSlotToPast } from "../helpers/slots.js";
import { pageSignIn } from "../helpers/ui.js";

const cancellationNotice =
  "Bookings can only be cancelled with more than 24 hours' notice.";

test("TC-14-01: Uncancelled past booking displays Past", async ({ page, apiContext }) => {
  // Creating a valid booking, then moving its slot into the past
  const { email, password } = await registerAndSignIn(apiContext);
  const slot = createFutureSlot();
  const { booking } = await createActiveBooking(apiContext, slot);

  const pastSlot = moveSlotToPast(slot);
  // Checking that the API still stores an active booking
  const checkPastBookingResponse = await apiContext.get(`/bookings/${booking.id}`);
  expect(checkPastBookingResponse.status()).toBe(200);
  const pastBookingDetails = await checkPastBookingResponse.json();
  expect(pastBookingDetails.startsAtUtc).toBe(pastSlot.startsAtUtc);
  expect(pastBookingDetails.status).toBe("active");
  expect(pastBookingDetails.canCancel).toBe(false);

  // Checking the My Bookings card
  await pageSignIn(page, email, password);
  await page.goto("/bookings");
  const bookingCard = page.getByTestId(`booking-${pastBookingDetails.id}`);
  const { date, time } = formatSlotForUI(pastSlot);
  await expect(bookingCard).toContainText(date);
  await expect(bookingCard).toContainText(time);
  await expect(bookingCard.locator(".booking-status")).toHaveText("Past");
  await expect(bookingCard.getByRole("button", { name: "Cancel booking" })).toHaveCount(
    0,
  );
  await expect(bookingCard.getByText(cancellationNotice)).toHaveCount(0);

  // Checking the same booking on its details page
  await bookingCard.getByRole("link", { name: `Appointment #${pastBookingDetails.id}` }).click();
  await expect(page).toHaveURL(`/bookings/${pastBookingDetails.id}`);
  const bookingDetailFields = page.locator(".detail-fields");
  await expect(bookingDetailFields).toContainText(date);
  await expect(bookingDetailFields).toContainText(time);
  await expect(bookingDetailFields.locator(".booking-status")).toHaveText("Past");
  await expect(bookingDetailFields.getByText(cancellationNotice)).toHaveCount(0);
});

test("TC-14-02: Cancelled past booking remains Cancelled", async ({
  page,
  apiContext,
}) => {
  // Cancelling a future booking before moving its slot into the past
  const { email, password } = await registerAndSignIn(apiContext);
  const slot = createFutureSlot();
  const { booking } = await createActiveBooking(apiContext, slot);

  const cancelBookingResponse = await apiContext.post(`/bookings/${booking.id}/cancel`);
  expect(cancelBookingResponse.status()).toBe(200);
  expect(await cancelBookingResponse.json()).toEqual(
    expect.objectContaining({ status: "cancelled" }),
  );
  const pastSlot = moveSlotToPast(slot);

  // Checking that the API still stores a cancelled booking
  const checkPastBookingResponse = await apiContext.get(`/bookings/${booking.id}`);
  expect(checkPastBookingResponse.status()).toBe(200);
  const pastBookingDetails = await checkPastBookingResponse.json();
  expect(pastBookingDetails.startsAtUtc).toBe(pastSlot.startsAtUtc);
  expect(pastBookingDetails.status).toBe("cancelled");
  expect(pastBookingDetails.canCancel).toBe(false);

  // Checking that My Bookings keeps the Cancelled label
  await pageSignIn(page, email, password);
  await page.goto("/bookings");
  const bookingCard = page.getByTestId(`booking-${pastBookingDetails.id}`);
  const { date, time } = formatSlotForUI(pastSlot);
  await expect(bookingCard).toContainText(date);
  await expect(bookingCard).toContainText(time);
  await expect(bookingCard.locator(".booking-status")).toHaveText("Cancelled");
  await expect(bookingCard.getByRole("button", { name: "Cancel booking" })).toHaveCount(
    0,
  );
  await expect(bookingCard.getByText(cancellationNotice)).toHaveCount(0);

  // Checking the same label on the booking details page
  await bookingCard.getByRole("link", { name: `Appointment #${pastBookingDetails.id}` }).click();
  await expect(page).toHaveURL(`/bookings/${pastBookingDetails.id}`);
  const bookingDetailFields = page.locator(".detail-fields");
  await expect(bookingDetailFields).toContainText(date);
  await expect(bookingDetailFields).toContainText(time);
  await expect(bookingDetailFields.locator(".booking-status")).toHaveText("Cancelled");
  await expect(bookingDetailFields.getByText(cancellationNotice)).toHaveCount(0);
});
