import { Router } from "express";
import { pool } from "../db";
import { requireAuth } from "../middleware/auth";
import { resolveDestination } from "../services/destination-resolver";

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
            transport,
            photo_author AS "photoAuthor",
            photo_author_url AS "photoAuthorUrl",
            photo_source_url AS "photoSourceUrl"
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

// POST /trips: създава ново пътуване
router.post("/", requireAuth, async (req, res) => {
  try {
    const userId = req.user!.userId;

    const {
      city,
      country,
      startDate,
      endDate,
      people,
      budget,
      from,
      transport,
    } = req.body;

    const validTransports = ["plane", "train", "bus", "car", "ship"];

    // Проверка на задължителните текстови полета
    if (
      typeof city !== "string" ||
      !city.trim() ||
      typeof country !== "string" ||
      !country.trim() ||
      typeof from !== "string" ||
      !from.trim()
    ) {
      return res.status(400).json({
        message: "City, country and departure city are required.",
      });
    }

    // Проверка на датите
    const validDate = (date: string) =>
      /^\d{4}-\d{2}-\d{2}$/.test(date) &&
      !Number.isNaN(Date.parse(`${date}T00:00:00Z`)) &&
      new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date;

    if (!validDate(startDate) || !validDate(endDate) || endDate < startDate) {
      return res.status(400).json({
        message: "Please provide valid travel dates.",
      });
    }

    // Проверка на броя пътуващи и бюджета
    if (
      !Number.isInteger(people) ||
      people < 1 ||
      !Number.isFinite(budget) ||
      budget < 0
    ) {
      return res.status(400).json({
        message: "Invalid number of travelers or budget.",
      });
    }

    // Проверка на транспорта
    if (!validTransports.includes(transport)) {
      return res.status(400).json({
        message: "Invalid transport type.",
      });
    }

    // Намиране на информацията за дестинацията
    const destination = await resolveDestination(city.trim(), country.trim());

    // Записване на пътуването
    const { rows } = await pool.query(
      `INSERT INTO trips (
        user_id,
        city,
        country,
        country_code,
        destination_image_url,
        flag_image_url,
        lat,
        lng,
        tags,
        start_date,
        end_date,
        people,
        budget,
        from_city,
        transport,
        photo_author,
        photo_author_url,
        photo_source_url
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9,
        $10, $11, $12, $13, $14, $15, $16, $17, $18
      )
      RETURNING
        id,
        city,
        country,
        country_code AS "countryCode",
        destination_image_url AS image,
        flag_image_url AS flag,
        lat,
        lng,
        tags,
        start_date AS "startDate",
        end_date AS "endDate",
        people,
        budget,
        from_city AS "from",
        transport,
        photo_author AS "photoAuthor",
        photo_author_url AS "photoAuthorUrl",
        photo_source_url AS "photoSourceUrl"`,
      [
        userId,
        city.trim(),
        country.trim(),
        destination.countryCode,
        destination.image,
        destination.flag,
        destination.lat,
        destination.lng,
        destination.tags,
        startDate,
        endDate,
        people,
        budget,
        from.trim(),
        transport,
        destination.photoAuthor,
        destination.photoAuthorUrl,
        destination.photoSourceUrl,
      ],
    );

    return res.status(201).json(rows[0]);
  } catch (error) {
    console.error("Error creating trip:", error);

    return res.status(500).json({
      message: "Could not create trip.",
    });
  }
});

export default router;
