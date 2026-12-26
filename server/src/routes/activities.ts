import { Router } from "express";
import { pool } from "../db";
import { requireAuth } from "../middleware/auth";
import { resolvePoint } from "../services/geocoder";

interface TripParams {
  tripId: string;
}

interface ActivityParams extends TripParams {
  activityId: string;
}

interface ActivityData {
  title: string;
  category: string;
  date: string;
  startTime: string | null;
  endTime: string | null;
  location: string | null;
}

// mergeParams позволява да се чете :tripId от адреса, към който е закачен router-ът
const router = Router({ mergeParams: true });

const FIELDS = `id, title, category, date,
  to_char(start_time, 'HH24:MI') AS "startTime",
  to_char(end_time, 'HH24:MI') AS "endTime",
  location, lat, lng`;

const CATEGORIES = [
  "sightseeing",
  "museum",
  "hiking",
  "beach",
  "shopping",
  "food",
  "other",
];
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const isValidDate = (value: unknown): value is string => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  const d = new Date(`${value}T00:00:00Z`);
  // обратната проверка хваща невалидни дати като 2026-02-31
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
};

const emptyToNull = (value: unknown): string | null =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : null;

function parseActivity(
  body: unknown,
  trip: { startDate: string; endDate: string },
): ActivityData | string {
  const { title, category, date, startTime, endTime, location } = (body ??
    {}) as Record<string, unknown>;

  if (
    typeof title !== "string" ||
    title.trim().length === 0 ||
    title.trim().length > 120
  ) {
    return "Title is required (up to 120 characters).";
  }
  if (typeof category !== "string" || !CATEGORIES.includes(category)) {
    return "Invalid category.";
  }
  if (!isValidDate(date)) {
    return "Invalid date.";
  }
  // датите са 'YYYY-MM-DD', затова низовете се сравняват коректно
  if (date < trip.startDate || date > trip.endDate) {
    return "The date must be within the trip dates.";
  }

  const start = emptyToNull(startTime);
  const end = emptyToNull(endTime);

  if (
    (start !== null && !TIME_RE.test(start)) ||
    (end !== null && !TIME_RE.test(end))
  ) {
    return "Invalid time.";
  }
  if (start !== null && end !== null && end < start) {
    return "End time must not be before start time.";
  }

  return {
    title: title.trim(),
    category,
    date,
    startTime: start,
    endTime: end,
    location: emptyToNull(location),
  };
}

// Проверява, че пътуването е на влезлия потребител, преди всеки маршрут
router.use(requireAuth, async (req, res, next) => {
  try {
    const tripId = Number(req.params.tripId);

    if (!Number.isInteger(tripId)) {
      return res.sendStatus(404);
    }

    const { rows } = await pool.query(
      `SELECT start_date AS "startDate", end_date AS "endDate", city, country, lat, lng
       FROM trips WHERE id = $1 AND user_id = $2`,
      [tripId, req.user!.userId],
    );

    if (rows.length === 0) {
      return res.sendStatus(404);
    }

    // пазим датите на пътуването за валидацията в POST/PATCH
    res.locals.trip = rows[0];
    return next();
  } catch (error) {
    console.error("Error checking trip ownership:", error);
    return res.status(500).json({ message: "Something went wrong." });
  }
});

router.get<TripParams>("/", async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT ${FIELDS} FROM activities
       WHERE trip_id = $1
       ORDER BY date ASC, start_time ASC NULLS LAST, id ASC`,
      [Number(req.params.tripId)],
    );
    res.json(rows);
  } catch (error) {
    console.error("Error loading activities:", error);
    res.status(500).json({ message: "Could not load the activities." });
  }
});

router.post<TripParams>("/", async (req, res) => {
  try {
    const parsed = parseActivity(req.body, res.locals.trip);
    if (typeof parsed === "string") {
      return res.status(400).json({ message: parsed });
    }

    const point = await resolvePoint(parsed.location, null, res.locals.trip);

    const { rows } = await pool.query(
      `INSERT INTO activities
         (trip_id, title, category, date, start_time, end_time, location, lat, lng)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING ${FIELDS}`,
      [
        Number(req.params.tripId),
        parsed.title,
        parsed.category,
        parsed.date,
        parsed.startTime,
        parsed.endTime,
        parsed.location,
        point?.lat ?? null,
        point?.lng ?? null,
      ],
    );
    return res.status(201).json(rows[0]);
  } catch (error) {
    console.error("Error adding activity:", error);
    return res.status(500).json({ message: "Could not add the activity." });
  }
});

// PATCH: клиентът праща всички полета, за да може да се изчисти час или локация
router.patch<ActivityParams>("/:activityId", async (req, res) => {
  try {
    const activityId = Number(req.params.activityId);

    if (!Number.isInteger(activityId)) {
      return res.sendStatus(404);
    }

    const parsed = parseActivity(req.body, res.locals.trip);
    if (typeof parsed === "string") {
      return res.status(400).json({ message: parsed });
    }

    const tripId = Number(req.params.tripId);

    const { rows: current } = await pool.query(
      `SELECT location, lat, lng FROM activities WHERE id = $1 AND trip_id = $2`,
      [activityId, tripId],
    );
    if (current.length === 0) {
      return res.sendStatus(404);
    }

    const point = await resolvePoint(
      parsed.location,
      current[0],
      res.locals.trip,
    );

    const { rows } = await pool.query(
      `UPDATE activities
       SET title = $1, category = $2, date = $3,
           start_time = $4, end_time = $5, location = $6,
           lat = $7, lng = $8
       WHERE id = $9 AND trip_id = $10
       RETURNING ${FIELDS}`,
      [
        parsed.title,
        parsed.category,
        parsed.date,
        parsed.startTime,
        parsed.endTime,
        parsed.location,
        point?.lat ?? null,
        point?.lng ?? null,
        activityId,
        tripId,
      ],
    );

    if (rows.length === 0) {
      return res.sendStatus(404);
    }
    return res.json(rows[0]);
  } catch (error) {
    console.error("Error updating activity:", error);
    return res.status(500).json({ message: "Could not update the activity." });
  }
});

router.delete<ActivityParams>("/:activityId", async (req, res) => {
  try {
    const activityId = Number(req.params.activityId);

    if (!Number.isInteger(activityId)) {
      return res.sendStatus(404);
    }

    const result = await pool.query(
      "DELETE FROM activities WHERE id = $1 AND trip_id = $2",
      [activityId, Number(req.params.tripId)],
    );

    return res.sendStatus(result.rowCount === 0 ? 404 : 204);
  } catch (error) {
    console.error("Error deleting activity:", error);
    return res.status(500).json({ message: "Could not delete the activity." });
  }
});

export default router;
