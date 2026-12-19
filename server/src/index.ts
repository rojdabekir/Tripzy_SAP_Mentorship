import "dotenv/config";
import cors from "cors";
import express from "express";
import { pool } from "./db";
import destinations from "./routes/destinations";
import trips from "./routes/trips";
import user from "./routes/user";
import auth from "./routes/auth";
import checklist from "./routes/checklist";
import notes from "./routes/notes";
import activities from "./routes/activities";
import reservations from "./routes/reservations";
import budget from "./routes/budget";

const app = express();
app.use(cors({ origin: "http://localhost:4200" }));
app.use(express.json());

app.use("/destinations", destinations);
app.use("/trips", trips);
app.use("/user", user);
app.use("/auth", auth);
app.use("/trips/:tripId/checklist", checklist);
app.use("/trips/:tripId/notes", notes);
app.use("/trips/:tripId/activities", activities);
app.use("/trips/:tripId/reservations", reservations);
app.use("/trips/:tripId/budget", budget);

// Проверка, че сървърът достига базата
app.get("/health", async (_, res) => {
  const result = await pool.query("SELECT NOW() AS now");
  res.json(result.rows[0]);
});

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () =>
  console.log(`API listening on http://localhost:${port}`),
);
