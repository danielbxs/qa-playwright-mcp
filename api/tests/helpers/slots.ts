import { expect, type APIRequestContext } from "@playwright/test";
import { DatabaseSync } from "node:sqlite";

export type Slot = { id: number; startsAtUtc: string };
type ApiSlot = { id: number; startsAtUtc: string; available: boolean };

export function createFutureSlot(): Slot {
  const db = new DatabaseSync(new URL("../../data/playwright.sqlite", import.meta.url), {
    timeout: 5000,
  });

  try {
    const hourMs = 60 * 60 * 1000;
    const sevenDaysMs = 7 * 24 * hourMs;
    const firstHourMs = Math.ceil((Date.now() + sevenDaysMs) / hourMs) * hourMs;
    const insert = db.prepare("INSERT OR IGNORE INTO slots (starts_at_utc) VALUES (?)");

    for (let hourOffset = 0; hourOffset < 100; hourOffset++) {
      const startsAtUtc = new Date(firstHourMs + hourOffset * hourMs).toISOString();

      const result = insert.run(startsAtUtc);

      if (Number(result.changes) === 1) {
        return { id: Number(result.lastInsertRowid), startsAtUtc };
      }
    }

    throw new Error("Could not create a unique future test slot.");
  } finally {
    db.close();
  }
}

export function countBookingsForSlot(slotId: number): number {
  const db = new DatabaseSync(new URL("../../data/playwright.sqlite", import.meta.url), {
    timeout: 5000,
  });

  try {
    const select = db.prepare("SELECT COUNT(*) AS total FROM bookings WHERE slot_id = ?");
    const result = select.get(slotId);
    if (result === undefined) {
      throw new Error("Booking count query returned no rows.");
    }

    return Number(result.total);
  } finally {
    db.close();
  }
}

export async function checkSlotStatus(
  request: APIRequestContext,
  slot: Slot,
  isAvailable: boolean,
) {
  const slotDate = slot.startsAtUtc.slice(0, 10);
  const checkSlotResponse = await request.get(`/slots?date=${slotDate}`);
  expect(checkSlotResponse.status()).toBe(200);
  const slotDetails = (await checkSlotResponse.json()) as { slots: ApiSlot[] };
  const foundSlot = slotDetails.slots.find((s) => s.id === slot.id);
  expect(foundSlot).toEqual({
    id: slot.id,
    startsAtUtc: slot.startsAtUtc,
    available: isAvailable,
  });
}
