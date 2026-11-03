import { TZDate } from "@date-fns/tz";
import { db } from "./db.js";
import { addDays } from "date-fns";

export function listSlotsForDate(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  const start = new TZDate(year, month - 1, day, "UTC");
  const end = addDays(start, 1);
  const statement = db.prepare(
    "SELECT id, starts_at_utc FROM slots WHERE starts_at_utc >= ? AND starts_at_utc < ? ORDER BY starts_at_utc",
  );
  const rows = statement.all(
    new Date(start.getTime()).toISOString(),
    new Date(end.getTime()).toISOString(),
  );
  return rows;
}
