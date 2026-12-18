import { Router } from "express";
import { pool } from "../db";
import { requireAuth } from "../middleware/auth";

interface TripParams {
  tripId: string;
}

interface ReservationParams extends TripParams {
  reservationId: string;
}

// Полетата, които зависят от категорията (всички освен title/category/startsAt)
type Field =
  | "location"
  | "fromPlace"
  | "toPlace"
  | "transportType"
  | "mealType"
  | "endsAt";

type ReservationData = Record<Field, string | null> & {
  category: string;
  title: string;
  startsAt: string;
};

// mergeParams позволява да се чете :tripId от адреса, към който е закачен router-ът
const router = Router({ mergeParams: true });

// to_char връща 'YYYY-MM-DDTHH:MM' - точно форматът на <input type="datetime-local">
const FIELDS = `id, category, title,
  to_char(starts_at, 'YYYY-MM-DD"T"HH24:MI') AS "startsAt",
  to_char(ends_at, 'YYYY-MM-DD"T"HH24:MI') AS "endsAt",
  location,
  from_place AS "fromPlace",
  to_place AS "toPlace",
  transport_type AS "transportType",
  meal_type AS "mealType"`;

const TRANSPORT_TYPES = ["plane", "train", "bus", "car", "ship"];
const MEAL_TYPES = ["breakfast", "brunch", "lunch", "dinner"];

// Какво е задължително и какво по избор за всяка категория.
// Всичко извън тези списъци се зануля, дори клиентът да го прати.
const CATEGORY_FIELDS: Record<
  string,
  { required: Field[]; optional: Field[] }
> = {
  transport: {
    required: ["transportType", "fromPlace", "toPlace", "endsAt"],
    optional: [],
  },
  restaurant: { required: ["location", "mealType"], optional: [] },
  accommodation: { required: ["location", "endsAt"], optional: [] },
  event: { required: ["location"], optional: ["endsAt"] },
  car_rental: { required: ["fromPlace", "toPlace", "endsAt"], optional: [] },
  other: { required: [], optional: ["location", "endsAt"] },
};
const CATEGORIES = Object.keys(CATEGORY_FIELDS);

// за съобщенията към клиента
const LABELS: Record<Field, string> = {
  location: "Location",
  fromPlace: "From",
  toPlace: "To",
  transportType: "Transport type",
  mealType: "Meal type",
  endsAt: "End date and time",
};

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const isValidDate = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  // обратната проверка хваща невалидни дати като 2026-02-31
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
};

// 'YYYY-MM-DDTHH:MM'
const isValidDateTime = (value: unknown): value is string => {
  if (typeof value !== "string") return false;
  const [date, time, ...rest] = value.split("T");
  return (
    rest.length === 0 &&
    !!date &&
    !!time &&
    isValidDate(date) &&
    TIME_RE.test(time)
  );
};

// Празен низ или липсваща стойност -> null (полето е по избор)
const emptyToNull = (value: unknown): string | null =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : null;

// Връща или валидни данни, или текст на грешката
function parseReservation(
  body: unknown,
  trip: { startDate: string; endDate: string },
): ReservationData | string {
  const raw = (body ?? {}) as Record<string, unknown>;
  const { category, title, startsAt } = raw;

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
  if (!isValidDateTime(startsAt)) {
    return "Invalid start date and time.";
  }

  // само началото трябва да е в рамките на пътуването: нощен полет за вкъщи
  // или check-out могат да завършат след end_date
  const startDay = startsAt.slice(0, 10);
  if (startDay < trip.startDate || startDay > trip.endDate) {
    return "The date must be within the trip dates.";
  }

  const rules = CATEGORY_FIELDS[category]!; // категорията е проверена по-горе
  const data: Record<Field, string | null> = {
    location: null,
    fromPlace: null,
    toPlace: null,
    transportType: null,
    mealType: null,
    endsAt: null,
  };

  for (const field of [...rules.required, ...rules.optional]) {
    const value = emptyToNull(raw[field]);
    if (value === null) {
      if (rules.required.includes(field))
        return `${LABELS[field]} is required.`;
      continue;
    }
    data[field] = value;
  }

  if (
    data.transportType !== null &&
    !TRANSPORT_TYPES.includes(data.transportType)
  ) {
    return "Invalid transport type.";
  }
  if (data.mealType !== null && !MEAL_TYPES.includes(data.mealType)) {
    return "Invalid meal type.";
  }
  for (const field of ["location", "fromPlace", "toPlace"] as const) {
    if ((data[field]?.length ?? 0) > 200)
      return `${LABELS[field]} is too long (up to 200 characters).`;
  }

  if (data.endsAt !== null) {
    if (!isValidDateTime(data.endsAt)) return "Invalid end date and time.";
    // при транспорт часовете са по местно време и краят може да е "преди" началото
    if (category !== "transport" && data.endsAt < startsAt) {
      return "The end must not be before the start.";
    }
  }

  return { category, title: title.trim(), startsAt, ...data };
}

// Подрежда стойностите в реда на колоните в INSERT/UPDATE
const toColumns = (r: ReservationData) => [
  r.category,
  r.title,
  r.startsAt,
  r.endsAt,
  r.location,
  r.fromPlace,
  r.toPlace,
  r.transportType,
  r.mealType,
];

// Проверява, че пътуването е на влезлия потребител, преди всеки маршрут
router.use(requireAuth, async (req, res, next) => {
  try {
    const tripId = Number(req.params.tripId);

    if (!Number.isInteger(tripId)) {
      return res.sendStatus(404);
    }

    const { rows } = await pool.query(
      `SELECT start_date AS "startDate", end_date AS "endDate"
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
      `SELECT ${FIELDS} FROM reservations
       WHERE trip_id = $1
       ORDER BY starts_at ASC, id ASC`,
      [Number(req.params.tripId)],
    );
    res.json(rows);
  } catch (error) {
    console.error("Error loading reservations:", error);
    res.status(500).json({ message: "Could not load the reservations." });
  }
});

router.post<TripParams>("/", async (req, res) => {
  try {
    const parsed = parseReservation(req.body, res.locals.trip);
    if (typeof parsed === "string") {
      return res.status(400).json({ message: parsed });
    }

    const { rows } = await pool.query(
      `INSERT INTO reservations
         (trip_id, category, title, starts_at, ends_at, location,
          from_place, to_place, transport_type, meal_type)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING ${FIELDS}`,
      [Number(req.params.tripId), ...toColumns(parsed)],
    );
    return res.status(201).json(rows[0]);
  } catch (error) {
    console.error("Error adding reservation:", error);
    return res.status(500).json({ message: "Could not add the reservation." });
  }
});

// PATCH: клиентът праща всички полета, за да може да се изчисти стойност
router.patch<ReservationParams>("/:reservationId", async (req, res) => {
  try {
    const reservationId = Number(req.params.reservationId);

    if (!Number.isInteger(reservationId)) {
      return res.sendStatus(404);
    }

    const parsed = parseReservation(req.body, res.locals.trip);
    if (typeof parsed === "string") {
      return res.status(400).json({ message: parsed });
    }

    const { rows } = await pool.query(
      `UPDATE reservations
       SET category = $1, title = $2, starts_at = $3, ends_at = $4, location = $5,
           from_place = $6, to_place = $7, transport_type = $8, meal_type = $9
       WHERE id = $10 AND trip_id = $11
       RETURNING ${FIELDS}`,
      [...toColumns(parsed), reservationId, Number(req.params.tripId)],
    );

    if (rows.length === 0) {
      return res.sendStatus(404);
    }
    return res.json(rows[0]);
  } catch (error) {
    console.error("Error updating reservation:", error);
    return res
      .status(500)
      .json({ message: "Could not update the reservation." });
  }
});

router.delete<ReservationParams>("/:reservationId", async (req, res) => {
  try {
    const reservationId = Number(req.params.reservationId);

    if (!Number.isInteger(reservationId)) {
      return res.sendStatus(404);
    }

    const result = await pool.query(
      "DELETE FROM reservations WHERE id = $1 AND trip_id = $2",
      [reservationId, Number(req.params.tripId)],
    );

    return res.sendStatus(result.rowCount === 0 ? 404 : 204);
  } catch (error) {
    console.error("Error deleting reservation:", error);
    return res
      .status(500)
      .json({ message: "Could not delete the reservation." });
  }
});

export default router;
