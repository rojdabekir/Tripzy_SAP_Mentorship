import "dotenv/config";
import cors from "cors";
import express from "express";
import { pool } from "./db";
import destinations from "./routes/destinations";
import trips from "./routes/trips";
import user from "./routes/user";
import auth from "./routes/auth";

const app = express();
app.use(cors({ origin: "http://localhost:4200" }));
app.use(express.json());

app.use("/destinations", destinations);
app.use("/trips", trips);
app.use("/user", user);
app.use("/auth", auth);

// Проверка, че сървърът достига базата
app.get("/health", async (_req, res) => {
  const result = await pool.query("SELECT NOW() AS now");
  res.json(result.rows[0]);
});

// app.get("/destinations", async (_req, res) => {
//   try {
//     const result = await pool.query("SELECT * FROM destinations ORDER BY id");

//     res.json(result.rows);
//   } catch (error) {
//     console.error("Error fetching destinations:", error);
//     res.status(500).json({ message: "Failed to fetch destinations" });
//   }
// });

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () =>
  console.log(`API listening on http://localhost:${port}`),
);
