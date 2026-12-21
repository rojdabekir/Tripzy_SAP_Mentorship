import { Router } from "express";
import { pool } from "../db";
import { requireAuth } from "../middleware/auth";
import {
  DestinationError,
  resolveDestination,
} from "../services/destination-resolver";

const VALID_TRANSPORTS = ["plane", "train", "bus", "car", "ship"];

const isValidDate = (date: unknown): date is string =>
  typeof date === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(date) &&
  !Number.isNaN(Date.parse(`${date}T00:00:00Z`)) &&
  new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date;

// Един списък колони за GET, POST и PATCH, така че да не се разминават
const TRIP_FIELDS = `
  id, city, country,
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
  photo_source_url AS "photoSourceUrl"`;

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const { rows } = await pool.query(
      `SELECT ${TRIP_FIELDS}
     FROM trips
     WHERE user_id = $1
     ORDER BY start_date`,
      [userId],
    );
    res.json(rows);
  } catch (error) {
    console.error("Error loading trips:", error);
    res.status(500).json({ message: "Could not load trips." });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const id = Number(req.params.id);

    if (!Number.isInteger(id)) {
      return res.sendStatus(404);
    }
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
  } catch (error) {
    console.error("Error deleting trip:", error);
    return res.status(500).json({ message: "Could not delete trip." });
  }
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

    if (
      !isValidDate(startDate) ||
      !isValidDate(endDate) ||
      endDate < startDate
    ) {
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
    if (!VALID_TRANSPORTS.includes(transport)) {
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
      RETURNING ${TRIP_FIELDS}`,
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
    if (error instanceof DestinationError) {
      return res
        .status(error.status)
        .json({ message: error.message, field: error.field });
    }

    console.error("Error creating trip:", error);
    return res.status(500).json({ message: "Could not create trip." });
  }
});

//update на пътуване
router.patch("/:id", requireAuth, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const id = Number(req.params.id);
    const { startDate, endDate, from, transport, people, budget } =
      req.body ?? {};

    if (!Number.isInteger(id)) {
      return res.sendStatus(404);
    }

    const valid =
      isValidDate(startDate) &&
      isValidDate(endDate) &&
      endDate >= startDate &&
      typeof from === "string" &&
      from.trim() !== "" &&
      VALID_TRANSPORTS.includes(transport) &&
      Number.isInteger(people) &&
      people >= 1 &&
      Number.isFinite(budget) &&
      budget >= 0;

    if (!valid) {
      return res
        .status(400)
        .json({ message: "Please check the trip details and try again." });
    }

    const { rows } = await pool.query(
      `UPDATE trips
       SET start_date = $1, end_date = $2, from_city = $3,
           transport = $4, people = $5, budget = $6
       WHERE id = $7 AND user_id = $8
       RETURNING ${TRIP_FIELDS}`,
      [startDate, endDate, from.trim(), transport, people, budget, id, userId],
    );

    if (rows.length === 0) {
      return res.sendStatus(404);
    }
    return res.json(rows[0]);
  } catch (error) {
    console.error("Error updating trip:", error);
    return res.status(500).json({ message: "Could not update trip." });
  }
});

export default router;
