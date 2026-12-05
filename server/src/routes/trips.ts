import { Router } from "express";
import { pool } from "../db";
import { requireAuth } from "../middleware/auth";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  const { rows } = await pool.query(
    `SELECT id, city, country,
            country_code AS "countryCode",
            destination_image_url AS "image",
            flag_image_url AS "flag",
            lat, lng, tags,
            start_date AS "startDate",
            end_date AS "endDate",
            people, budget,
            from_city AS "from",
            transport
     FROM trips
     WHERE user_id = $1
     ORDER BY start_date`,
    [userId],
  );
  res.json(rows);
});

router.delete("/:id", requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  const result = await pool.query(
    `DELETE FROM trips WHERE id = $1 AND user_id = $2`,
    [Number(req.params.id), userId],
  );

  // rowCount е колко реда са изтрити; 0 значи, че няма такова пътуване
  if (result.rowCount === 0) {
    res.sendStatus(404);
    return;
  }
  res.sendStatus(204);
});

export default router;
