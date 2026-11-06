import { TZDate } from "@date-fns/tz";
import { db } from "../db.js";
import { addDays, startOfDay } from "date-fns";
import { formatProviderDate, PROVIDER_TIME_ZONE } from "./provider.js";

const insertSlot = db.prepare(`
  INSERT INTO slots (starts_at_utc)
  VALUES (?)
  ON CONFLICT(starts_at_utc) DO NOTHING
`);

const firstDay = addDays(startOfDay(new TZDate(Date.now(), PROVIDER_TIME_ZONE)), 1);
const hours = [9, 10, 13, 14, 16, 17];

let insertedCount = 0;

for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
  const day = addDays(firstDay, dayOffset);

  for (const hour of hours) {
    const slotStart = new TZDate(
      day.getFullYear(),
      day.getMonth(),
      day.getDate(),
      hour,
      0,
      PROVIDER_TIME_ZONE,
    );

    const timestamp = new Date(slotStart.getTime()).toISOString();
    const result = insertSlot.run(timestamp);
    insertedCount += Number(result.changes);
  }
}

const firstDate = formatProviderDate(firstDay);
const lastDate = formatProviderDate(addDays(firstDay, 6));
console.log(`Slots for ${firstDate} through ${lastDate} (${PROVIDER_TIME_ZONE}). New slots: ${insertedCount}.`);
