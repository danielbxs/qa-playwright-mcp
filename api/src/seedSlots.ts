import { TZDate } from "@date-fns/tz";
import { db } from "./db.js";
import { addDays, startOfDay } from "date-fns";

const insertSlot = db.prepare(`
  INSERT INTO slots (starts_at_utc)
  VALUES (?)
  ON CONFLICT(starts_at_utc) DO NOTHING
`);

const firstDay = addDays(startOfDay(new TZDate(Date.now(), "UTC")), 1);
const times = [
  { hour: 9, minute: 0 },
  { hour: 9, minute: 30 },
];

let insertedCount = 0;

for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
  const day = addDays(firstDay, dayOffset);

  for (const time of times) {
    const slotStart = new TZDate(
      day.getFullYear(),
      day.getMonth(),
      day.getDate(),
      time.hour,
      time.minute,
      "UTC",
    );

    const timestamp = new Date(slotStart.getTime()).toISOString();
    const result = insertSlot.run(timestamp);
    insertedCount += Number(result.changes);
  }
}

const firstDate = firstDay.toISOString().slice(0, 10);
const lastDate = addDays(firstDay, 6).toISOString().slice(0, 10);
console.log(`Slots for ${firstDate} through ${lastDate}. New slots: ${insertedCount}.`);
