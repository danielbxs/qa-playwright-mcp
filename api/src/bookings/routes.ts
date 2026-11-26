import { Router, type Request } from "express";
import {
  cancelBooking,
  createBooking,
  getAccountBooking,
  listAccountBookings,
} from "./bookings.js";
import { getSessionAccount, getSessionToken } from "../auth/sessions.js";
import { PROVIDER_TIME_ZONE } from "../slots/provider.js";

export function createBookingRouter(
  cancellationClock: (req: Request) => Date = () => new Date(),
): Router {
  const router = Router();

  router.post("/", (req, res) => {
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

  router.get("/", (req, res) => {
    const token = getSessionToken(req.headers.cookie);
    const account = token ? getSessionAccount(token) : null;
    if (account === null) {
      res.status(401).json({ error: "Sign in to view your bookings." });
      return;
    }

    res.status(200).json({ timeZone: PROVIDER_TIME_ZONE, bookings: listAccountBookings(account.id) });
  });

  router.get("/:id", (req, res) => {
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

  router.post("/:id/cancel", (req, res) => {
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

    const result = cancelBooking(account.id, bookingId, cancellationClock(req));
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

  return router;
}
