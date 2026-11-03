import { db } from "./db.js";

const findSlot = db.prepare("SELECT id, starts_at_utc FROM slots WHERE id = ?");
const insertBooking = db.prepare(
  "INSERT INTO bookings (account_id, slot_id, status, created_at) " +
    "VALUES (?, ?, 'active', ?) ON CONFLICT DO NOTHING",
);

export type CreateBookingResult =
  | { kind: "created"; booking: { id: number; slotId: number; status: "active" } }
  | { kind: "missing" }
  | { kind: "past" }
  | { kind: "taken" };

export function createBooking(accountId: number, slotId: number): CreateBookingResult {
  const slot = findSlot.get(slotId);
  if (!slot) return { kind: "missing" };

  const now = new Date().toISOString();
  if (String(slot.starts_at_utc) <= now) return { kind: "past" };

  const result = insertBooking.run(accountId, slotId, now);
  if (Number(result.changes) === 0) return { kind: "taken" };

  return {
    kind: "created",
    booking: {
      id: Number(result.lastInsertRowid),
      slotId,
      status: "active",
    },
  };
}
