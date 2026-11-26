import express, { type Request } from "express";
import { authRouter } from "./auth/routes.js";
import { createBookingRouter } from "./bookings/routes.js";
import { slotRouter } from "./slots/routes.js";
import { nextProviderDate, PROVIDER_TIME_ZONE } from "./slots/provider.js";

export function createApp(cancellationClock?: (req: Request) => Date) {
  const app = express();

  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.get("/config", (_req, res) => {
    res.status(200).json({ timeZone: PROVIDER_TIME_ZONE, defaultDate: nextProviderDate() });
  });

  app.use("/auth", authRouter);
  app.use("/bookings", createBookingRouter(cancellationClock));
  app.use("/slots", slotRouter);

  return app;
}
