import {
  expect,
  type Page,
  type APIRequestContext,
  type Locator,
} from "@playwright/test";
import { DatabaseSync } from "node:sqlite";

export type Slot = { id: number; startsAtUtc: string };
type ApiSlot = { id: number; startsAtUtc: string; available: boolean };

type SlotWindow = { earliestHoursAhead: number; latestHoursAhead: number };
type FormattedSlot = { date: string; time: string };
export function createFutureSlot(
  window: SlotWindow = { earliestHoursAhead: 7 * 24, latestHoursAhead: 7 * 24 + 100 },
): Slot {
  if (
    !Number.isFinite(window.earliestHoursAhead) ||
    !Number.isFinite(window.latestHoursAhead) ||
    window.earliestHoursAhead <= 0 ||
    window.latestHoursAhead <= window.earliestHoursAhead
  ) {
    throw new Error("Invalid future slot time window.");
  }

  const db = new DatabaseSync(new URL("../../data/playwright.sqlite", import.meta.url), {
    timeout: 5000,
  });

  try {
    const hourMs = 60 * 60 * 1000;
    const nowMs = Date.now();
    const firstHourMs =
      Math.ceil((nowMs + window.earliestHoursAhead * hourMs) / hourMs) * hourMs;
    const latestHourMs = nowMs + window.latestHoursAhead * hourMs;
    const insert = db.prepare("INSERT OR IGNORE INTO slots (starts_at_utc) VALUES (?)");

    for (
      let candidateMs = firstHourMs;
      candidateMs < latestHourMs;
      candidateMs += hourMs
    ) {
      const startsAtUtc = new Date(candidateMs).toISOString();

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

export function createPastSlot(): Slot {
  const db = new DatabaseSync(new URL("../../data/playwright.sqlite", import.meta.url), {
    timeout: 5000,
  });

  try {
    const startsAtUtc = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const result = db
      .prepare("INSERT INTO slots (starts_at_utc) VALUES (?)")
      .run(startsAtUtc);
    return { id: Number(result.lastInsertRowid), startsAtUtc };
  } finally {
    db.close();
  }
}

export function moveSlotToPast(slot: Slot): Slot {
  const db = new DatabaseSync(new URL("../../data/playwright.sqlite", import.meta.url), {
    timeout: 5000,
  });

  try {
    const hourMs = 60 * 60 * 1000;
    const currentHourMs = Math.floor(Date.now() / hourMs) * hourMs;
    const findStartTime = db.prepare("SELECT id FROM slots WHERE starts_at_utc = ?");
    const updateSlot = db.prepare("UPDATE slots SET starts_at_utc = ? WHERE id = ?");

    for (let hoursBack = 1; hoursBack <= 100; hoursBack++) {
      const startsAtUtc = new Date(currentHourMs - hoursBack * hourMs).toISOString();
      if (findStartTime.get(startsAtUtc) !== undefined) continue;

      const result = updateSlot.run(startsAtUtc, slot.id);
      if (Number(result.changes) !== 1) {
        throw new Error(`Could not find test slot ${slot.id} to move into the past.`);
      }
      return { id: slot.id, startsAtUtc };
    }

    throw new Error("Could not find a unique past time for the test slot.");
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
export async function openSlot(
  slot: Slot,
  page: Page,
  navigate: boolean = true,
): Promise<Locator> {
  const slotDate = slot.startsAtUtc.slice(0, 10);
  if (navigate) {
    await page.goto("/");
  }
  const dateField = page.getByLabel("Date");
  await dateField.fill(slotDate);
  await expect(dateField).toHaveValue(slotDate);
  const slotCard = page.getByTestId(`slot-${slot.id}`);
  return slotCard;
}

export function formatSlotForUI(slot: Slot): FormattedSlot {
  const date = new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(slot.startsAtUtc));

  const time = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(slot.startsAtUtc));

  return { date, time };
}
