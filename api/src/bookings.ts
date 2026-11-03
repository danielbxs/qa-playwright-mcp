import { db } from "./db.js";

const findSlot = db.prepare("SELECT id, starts_at_utc FROM slots WHERE id = ?");
const insertBooking = db.prepare(
  "INSERT INTO bookings (account_id, slot_id, status, created_at) " +
    "VALUES (?, ?, 'active', ?) ON CONFLICT DO NOTHING",
);
const findAccountBookings = db.prepare(
  "SELECT b.id, b.slot_id, s.starts_at_utc, b.status " +
    "FROM bookings b JOIN slots s ON s.id = b.slot_id " +
    "WHERE b.account_id = ? ORDER BY s.starts_at_utc DESC, b.id DESC",
);
const findAccountBooking = db.prepare(
  "SELECT b.id, b.slot_id, s.starts_at_utc, b.status " +
    "FROM bookings b JOIN slots s ON s.id = b.slot_id " +
    "WHERE b.id = ? AND b.account_id = ?",
);

export type BookingDetails = {
  id: number;
  slotId: number;
  startsAtUtc: string;
  status: "active" | "cancelled";
};

function toBookingDetails(row: Record<string, unknown>): BookingDetails {
  return {
    id: Number(row.id),
    slotId: Number(row.slot_id),
    startsAtUtc: String(row.starts_at_utc),
    status: row.status as BookingDetails["status"],
  };
}

export function listAccountBookings(accountId: number): BookingDetails[] {
  return findAccountBookings.all(accountId).map(toBookingDetails);
}

export function getAccountBooking(accountId: number, bookingId: number): BookingDetails | null {
  const row = findAccountBooking.get(bookingId, accountId);
  return row ? toBookingDetails(row) : null;
}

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
