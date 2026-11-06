import { db } from "../db.js";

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
const markBookingCancelled = db.prepare(
  "UPDATE bookings SET status = 'cancelled', cancelled_at = ? " +
    "WHERE id = ? AND account_id = ? AND status = 'active' " +
    "AND (SELECT starts_at_utc FROM slots WHERE id = bookings.slot_id) > ?",
);

const CANCELLATION_NOTICE_MS = 24 * 60 * 60 * 1000;

function cancellationCutoff(now: Date): string {
  return new Date(now.getTime() + CANCELLATION_NOTICE_MS).toISOString();
}

export type BookingDetails = {
  id: number;
  slotId: number;
  startsAtUtc: string;
  status: "active" | "cancelled";
  canCancel: boolean;
};

function toBookingDetails(row: Record<string, unknown>, now: Date): BookingDetails {
  const startsAtUtc = String(row.starts_at_utc);
  const status = row.status as BookingDetails["status"];
  return {
    id: Number(row.id),
    slotId: Number(row.slot_id),
    startsAtUtc,
    status,
    canCancel: status === "active" && startsAtUtc > cancellationCutoff(now),
  };
}

export function listAccountBookings(accountId: number, now = new Date()): BookingDetails[] {
  return findAccountBookings.all(accountId).map((row) => toBookingDetails(row, now));
}

export function getAccountBooking(
  accountId: number,
  bookingId: number,
  now = new Date(),
): BookingDetails | null {
  const row = findAccountBooking.get(bookingId, accountId);
  return row ? toBookingDetails(row, now) : null;
}

export type CancelBookingResult =
  | { kind: "cancelled"; booking: BookingDetails }
  | { kind: "missing" }
  | { kind: "alreadyCancelled" }
  | { kind: "tooLate" };

export function cancelBooking(
  accountId: number,
  bookingId: number,
  now = new Date(),
): CancelBookingResult {
  const booking = getAccountBooking(accountId, bookingId, now);
  if (booking === null) return { kind: "missing" };
  if (booking.status === "cancelled") return { kind: "alreadyCancelled" };
  if (!booking.canCancel) return { kind: "tooLate" };

  const changed = markBookingCancelled.run(
    now.toISOString(),
    bookingId,
    accountId,
    cancellationCutoff(now),
  );
  if (Number(changed.changes) === 0) return { kind: "alreadyCancelled" };

  return {
    kind: "cancelled",
    booking: { ...booking, status: "cancelled", canCancel: false },
  };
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
