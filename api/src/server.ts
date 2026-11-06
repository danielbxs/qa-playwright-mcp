import express from "express";
import { authRouter } from "./auth/routes.js";
import { bookingRouter } from "./bookings/routes.js";
import { slotRouter } from "./slots/routes.js";
import { nextProviderDate, PROVIDER_TIME_ZONE } from "./slots/provider.js";

const app = express();
const PORT = Number(process.env.PORT ?? 3000);

app.use(express.json());

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.get("/config", (_req, res) => {
  res.status(200).json({ timeZone: PROVIDER_TIME_ZONE, defaultDate: nextProviderDate() });
});

app.use("/auth", authRouter);
app.use("/bookings", bookingRouter);
app.use("/slots", slotRouter);

app.listen(PORT, () => {
  console.log(`Listening to requests on port ${PORT}`);
});
