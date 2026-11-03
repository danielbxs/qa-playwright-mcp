import express from "express";
import { createAccount } from "./accounts.js";
import { listSlotsForDate } from "./slotQueries.js";
const app = express();
const PORT = 3000;

app.use(express.json());

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.post("/auth/register", async (req, res) => {
  const body: unknown = req.body;

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    res.status(400).json({ error: "Name, email, and password are required." });
    return;
  }

  const fields = body as Record<string, unknown>;
  const { name, email, password } = fields;

  if (typeof name !== "string" || name.trim() === "") {
    res.status(400).json({ error: "Name is required." });
    return;
  }

  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email.trim())) {
    res.status(400).json({ error: "Enter a valid email address." });
    return;
  }

  if (
    typeof password !== "string" ||
    Array.from(password).length < 8 ||
    Array.from(password).length > 128
  ) {
    res.status(400).json({ error: "Password must be between 8 to 128 characters." });
    return;
  }

  const account = await createAccount({
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
  });

  if (account === null) {
    res.status(409).json({ error: "Email address is already in use." });
    return;
  }

  res.status(201).json(account);
});

app.get("/slots", (req, res) => {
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
    available: true,
  }));

  res.status(200).json({ date, timeZone: "UTC", slots });
});

app.listen(PORT, () => {
  console.log(`Listening to requests on port ${PORT}`);
});
