import { DatabaseSync } from "node:sqlite";
import { mkdirSync, readFileSync } from "node:fs";

mkdirSync(new URL("../data/", import.meta.url), { recursive: true });

export const db = new DatabaseSync(
  process.env.BOOKING_DB_PATH ?? new URL("../data/booking.sqlite", import.meta.url),
  { timeout: 5000 },
);
db.exec("PRAGMA foreign_keys = ON");

const schema = readFileSync(new URL("../schema.sql", import.meta.url), "utf-8");
db.exec(schema);
