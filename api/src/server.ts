import express from "express";
import { authenticateAccount, createAccount } from "./accounts.js";
import {
  cancelBooking,
  createBooking,
  getAccountBooking,
  listAccountBookings,
} from "./bookings.js";
import {
  createSession,
  endSession,
  getSessionAccount,
  getSessionToken,
  SESSION_COOKIE,
  SESSION_LIFETIME_MS,
} from "./sessions.js";
import { listSlotsForDate } from "./slotQueries.js";
import { nextProviderDate, PROVIDER_TIME_ZONE } from "./provider.js";
const app = express();
const PORT = Number(process.env.PORT ?? 3000);

app.use(express.json());

const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.get("/config", (_req, res) => {
  res.status(200).json({ timeZone: PROVIDER_TIME_ZONE, defaultDate: nextProviderDate() });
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
    res.status(400).json({ error: "Name is required.", field: "name" });
    return;
  }

  if (!/^\p{L}[\p{L}\p{M}]*(?: \p{L}[\p{L}\p{M}]*)*$/u.test(name.trim())) {
    res.status(400).json({ error: "Name can contain letters and spaces only.", field: "name" });
    return;
  }

  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email.trim())) {
    res.status(400).json({ error: "Enter a valid email address.", field: "email" });
    return;
  }

  if (
    typeof password !== "string" ||
    Array.from(password).length < 8 ||
    Array.from(password).length > 128
  ) {
    res.status(400).json({ error: "Password must be 8 to 128 characters.", field: "password" });
    return;
  }

  if (password.trim() === "") {
    res.status(400).json({ error: "Password must contain a non-space character.", field: "password" });
    return;
  }

  const account = await createAccount({
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
  });

  if (account === null) {
    res.status(409).json({ error: "Email address is already in use.", field: "email" });
    return;
  }

  res.status(201).json(account);
});

app.post("/auth/signin", async (req, res) => {
  const body: unknown = req.body;

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    res.status(400).json({ error: "Email and password are required." });
    return;
  }

  const fields = body as Record<string, unknown>;
  const { email, password } = fields;

  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email.trim())) {
    res.status(400).json({ error: "Enter a valid email address.", field: "email" });
    return;
  }

  if (typeof password !== "string" || password === "") {
    res.status(400).json({ error: "Password is required.", field: "password" });
    return;
  }

  const account = await authenticateAccount(email.trim().toLowerCase(), password);

  if (account === null) {
    res.status(401).json({ error: "Incorrect email or password." });
    return;
  }

  const token = createSession(account.id);
  res.cookie(SESSION_COOKIE, token, {
    ...sessionCookieOptions,
    maxAge: SESSION_LIFETIME_MS,
  });
  res.status(200).json({ account });
});

app.post("/auth/signout", (req, res) => {
  const token = getSessionToken(req.headers.cookie);

  if (!token || !endSession(token)) {
    res.clearCookie(SESSION_COOKIE, sessionCookieOptions);
    res.status(401).json({ error: "No valid session." });
    return;
  }

  res.clearCookie(SESSION_COOKIE, sessionCookieOptions);
  res.status(200).json({ message: "Signed out." });
});

app.get("/auth/me", (req, res) => {
  const token = getSessionToken(req.headers.cookie);
  const account = token ? getSessionAccount(token) : null;

  if (account === null) {
    res.status(401).json({ error: "No valid session." });
    return;
  }

  res.status(200).json({ account });
});

app.post("/bookings", (req, res) => {
  const token = getSessionToken(req.headers.cookie);
  const account = token ? getSessionAccount(token) : null;
  if (account === null) {
    res.status(401).json({ error: "Sign in to book an appointment." });
    return;
  }

  const body: unknown = req.body;
  const slotId =
    typeof body === "object" && body !== null && !Array.isArray(body)
      ? (body as Record<string, unknown>).slotId
      : undefined;

  if (typeof slotId !== "number" || !Number.isSafeInteger(slotId) || slotId <= 0) {
    res.status(400).json({ error: "A valid slot ID is required." });
    return;
  }

  const result = createBooking(account.id, slotId);

  if (result.kind === "missing") {
    res.status(404).json({ error: "Slot not found." });
    return;
  }
  if (result.kind === "past") {
    res.status(409).json({ error: "This appointment time has passed." });
    return;
  }
  if (result.kind === "taken") {
    res.status(409).json({ error: "This slot has already been booked." });
    return;
  }

  res.status(201).json(result.booking);
});

app.get("/bookings", (req, res) => {
  const token = getSessionToken(req.headers.cookie);
  const account = token ? getSessionAccount(token) : null;
  if (account === null) {
    res.status(401).json({ error: "Sign in to view your bookings." });
    return;
  }

  res.status(200).json({ timeZone: PROVIDER_TIME_ZONE, bookings: listAccountBookings(account.id) });
});

app.get("/bookings/:id", (req, res) => {
  const token = getSessionToken(req.headers.cookie);
  const account = token ? getSessionAccount(token) : null;
  if (account === null) {
    res.status(401).json({ error: "Sign in to view your bookings." });
    return;
  }

  const bookingId = Number(req.params.id);
  if (!Number.isSafeInteger(bookingId) || bookingId <= 0) {
    res.status(404).json({ error: "Booking not found." });
    return;
  }

  const booking = getAccountBooking(account.id, bookingId);
  if (booking === null) {
    res.status(404).json({ error: "Booking not found." });
    return;
  }

  res.status(200).json({ ...booking, timeZone: PROVIDER_TIME_ZONE });
});

app.post("/bookings/:id/cancel", (req, res) => {
  const token = getSessionToken(req.headers.cookie);
  const account = token ? getSessionAccount(token) : null;
  if (account === null) {
    res.status(401).json({ error: "Sign in to cancel a booking." });
    return;
  }

  const bookingId = Number(req.params.id);
  if (!Number.isSafeInteger(bookingId) || bookingId <= 0) {
    res.status(404).json({ error: "Booking not found." });
    return;
  }

  const result = cancelBooking(account.id, bookingId);
  if (result.kind === "missing") {
    res.status(404).json({ error: "Booking not found." });
    return;
  }
  if (result.kind === "alreadyCancelled") {
    res.status(409).json({ error: "This booking has already been cancelled." });
    return;
  }
  if (result.kind === "tooLate") {
    res.status(409).json({ error: "Bookings require more than 24 hours' cancellation notice." });
    return;
  }

  res.status(200).json(result.booking);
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
    available: Boolean(row.available),
  }));

  res.status(200).json({ date, timeZone: PROVIDER_TIME_ZONE, slots });
});

app.listen(PORT, () => {
  console.log(`Listening to requests on port ${PORT}`);
});
