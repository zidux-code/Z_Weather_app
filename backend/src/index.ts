import express from "express";
import cors from "cors";
import forecastRouter from "./routes/forecast.js";
import geocodeRouter from "./routes/geocode.js";

const app = express();
app.use(cors());

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api", forecastRouter);
app.use("/api", geocodeRouter);

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => {
  console.log(`Weather aggregation backend listening on port ${port}`);
});
