import { Router } from "express";
import { requireAuth, optionalAuth } from "../middleware/auth";
import { pool } from "../db";

const router = Router();

// GET /destinations: всички дестинации, с отбелязани любимите на потребителя
router.get("/", optionalAuth, async (req, res) => {
  const userId = req.user?.userId ?? null;

  const { rows } = await pool.query(
    `SELECT d.id, d.city, d.country,
            d.country_code AS "countryCode",
            d.duration, d.budget,
            d.image_url AS "image",
            d.tags,
            (f.user_id IS NOT NULL) AS favorite
     FROM destinations d
     LEFT JOIN favorites f
       ON f.destination_id = d.id AND f.user_id = $1
     ORDER BY d.id`,
    [userId],
  );

  res.json(rows);
});

// PUT /destinations/5/favorite: добавя в любимите
router.put("/:id/favorite", requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  const destinationId = Number(req.params.id);

  await pool.query(
    `INSERT INTO favorites (user_id, destination_id)
     VALUES ($1, $2)
     ON CONFLICT DO NOTHING`,
    [userId, destinationId],
  );

  res.sendStatus(204);
});

// DELETE /destinations/5/favorite: маха от любимите
router.delete("/:id/favorite", requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  const destinationId = Number(req.params.id);

  await pool.query(
    `DELETE FROM favorites
     WHERE user_id = $1 AND destination_id = $2`,
    [userId, destinationId],
  );

  res.sendStatus(204);
});

export default router;
