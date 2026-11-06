import { TZDate } from "@date-fns/tz";
import { db } from "../db.js";
import { addDays } from "date-fns";
import { PROVIDER_TIME_ZONE } from "./provider.js";

export function listSlotsForDate(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  const start = new TZDate(year, month - 1, day, PROVIDER_TIME_ZONE);
  const end = addDays(start, 1);
  const statement = db.prepare(
    "SELECT slots.id, slots.starts_at_utc, " +
      "NOT EXISTS (SELECT 1 FROM bookings WHERE bookings.slot_id = slots.id " +
      "AND bookings.status = 'active') AS available " +
      "FROM slots WHERE slots.starts_at_utc >= ? AND slots.starts_at_utc < ? " +
      "ORDER BY slots.starts_at_utc",
  );
  const rows = statement.all(
    new Date(start.getTime()).toISOString(),
    new Date(end.getTime()).toISOString(),
  );
  return rows;
}
