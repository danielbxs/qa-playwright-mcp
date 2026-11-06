import { Router } from "express";
import { listSlotsForDate } from "./slotQueries.js";
import { PROVIDER_TIME_ZONE } from "./provider.js";

const router = Router();
export { router as slotRouter };

router.get("/", (req, res) => {
  const date = req.query.date;

  if (typeof date !== "string" || date.trim() === "") {
    res.status(400).json({ error: "Invalid date type or empty" });
    return;
  }

  const dateHasCorrectFormat = /^\d{4}-\d{2}-\d{2}$/.test(date);
  if (!dateHasCorrectFormat) {
    res.status(400).json({ error: "Invalid date format. Use YYYY-MM-DD" });
    return;
  }

  const parsedDate = new Date(`${date}T00:00:00.000Z`);
  const isRealDate =
    !Number.isNaN(parsedDate.getTime()) && parsedDate.toISOString().slice(0, 10) === date;

  if (!isRealDate) {
    res.status(400).json({ error: "Date provided is not a real date" });
    return;
  }

  const slots = listSlotsForDate(date).map((row) => ({
    id: Number(row.id),
    startsAtUtc: String(row.starts_at_utc),
    available: Boolean(row.available),
  }));

  res.status(200).json({ date, timeZone: PROVIDER_TIME_ZONE, slots });
});
