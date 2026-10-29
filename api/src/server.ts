import express from "express";
const app = express();
const PORT = 3000;

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.listen(PORT, () => {
  console.log(`Listening to requests on port ${PORT}`);
});
