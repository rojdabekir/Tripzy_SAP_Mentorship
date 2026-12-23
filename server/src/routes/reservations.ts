import { type RequestHandler, Router } from "express";
import { pool } from "../db";
import { requireAuth } from "../middleware/auth";
import { randomUUID } from "node:crypto";
import { mkdirSync, promises as fsp } from "node:fs";
import { basename, join, resolve } from "node:path";
import multer from "multer";
import { resolvePoint } from "../services/geocoder";

interface TripParams {
  tripId: string;
}

interface ReservationParams extends TripParams {
  reservationId: string;
}

interface TicketParams extends ReservationParams {
  ticketId: string;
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
  location, lat, lng,
  from_place AS "fromPlace",
  to_place AS "toPlace",
  transport_type AS "transportType",
  meal_type AS "mealType",
  COALESCE(
    (SELECT json_agg(
       json_build_object('id', t.id, 'title', t.title, 'fileName', t.original_name)
       ORDER BY t.id)
     FROM reservation_tickets t
     WHERE t.reservation_id = reservations.id),
    '[]'::json
  ) AS tickets`;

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

// Билет може да се прикачи само към тези категории
const TICKET_CATEGORIES = ["transport", "event"];

const UPLOAD_DIR = resolve("uploads", "tickets");
mkdirSync(UPLOAD_DIR, { recursive: true });

// Разширението идва от типа, а не от името на файла, което праща клиентът
const FILE_EXTENSIONS: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) =>
      cb(null, `${randomUUID()}${FILE_EXTENSIONS[file.mimetype]}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    if (Object.keys(FILE_EXTENSIONS).includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only JPG, PNG or WebP images are allowed."));
    }
  },
});

// Обвивка, за да връщаме 400 със съобщение при проблем с файла
const uploadTicket: RequestHandler<any> = (req, res, next) => {
  upload.single("ticket")(req, res, (error: unknown) => {
    if (error instanceof multer.MulterError) {
      return res.status(400).json({
        message:
          error.code === "LIMIT_FILE_SIZE"
            ? "The photo must be up to 5 MB."
            : "Invalid upload.",
      });
    }
    if (error) {
      return res.status(400).json({
        message: error instanceof Error ? error.message : "Upload failed.",
      });
    }
    return next();
  });
};

// Трие файл от диска; ако липсва, не е проблем
const removeFile = async (filename: string | null | undefined) => {
  if (!filename) return;
  await fsp.unlink(join(UPLOAD_DIR, basename(filename))).catch(() => {});
};

const MAX_TICKETS = 10;

// Резервацията с актуалния списък от снимки
const loadReservation = async (reservationId: number, tripId: number) => {
  const { rows } = await pool.query(
    `SELECT ${FIELDS} FROM reservations WHERE id = $1 AND trip_id = $2`,
    [reservationId, tripId],
  );
  return rows[0] ?? null;
};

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

    const point = await resolvePoint(parsed.location, null, res.locals.trip);

    const { rows } = await pool.query(
      `INSERT INTO reservations
         (trip_id, category, title, starts_at, ends_at, location,
          from_place, to_place, transport_type, meal_type, lat, lng)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       RETURNING ${FIELDS}`,
      [
        Number(req.params.tripId),
        ...toColumns(parsed),
        point?.lat ?? null,
        point?.lng ?? null,
      ],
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

    const tripId = Number(req.params.tripId);

    const { rows: current } = await pool.query(
      `SELECT location, lat, lng FROM reservations WHERE id = $1 AND trip_id = $2`,
      [reservationId, tripId],
    );
    if (current.length === 0) {
      return res.sendStatus(404);
    }

    const point = await resolvePoint(
      parsed.location,
      current[0],
      res.locals.trip,
    );

    // ако новата категория не позволява снимки, ги махаме (и редовете, и файловете)
    let removedFiles: string[] = [];
    if (!TICKET_CATEGORIES.includes(parsed.category)) {
      const { rows: removed } = await pool.query(
        `DELETE FROM reservation_tickets t USING reservations r
         WHERE t.reservation_id = r.id AND r.id = $1 AND r.trip_id = $2
         RETURNING t.file_name AS "fileName"`,
        [reservationId, tripId],
      );
      removedFiles = removed.map((row) => row.fileName);
    }

    const { rows } = await pool.query(
      `UPDATE reservations
       SET category = $1, title = $2, starts_at = $3, ends_at = $4, location = $5,
           from_place = $6, to_place = $7, transport_type = $8, meal_type = $9,
           lat = $10, lng = $11
       WHERE id = $12 AND trip_id = $13
       RETURNING ${FIELDS}`,
      [
        ...toColumns(parsed),
        point?.lat ?? null,
        point?.lng ?? null,
        reservationId,
        tripId,
      ],
    );

    if (rows.length === 0) {
      return res.sendStatus(404);
    }
    await Promise.all(removedFiles.map(removeFile));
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

    const tripId = Number(req.params.tripId);

    // първо взимаме файловете, защото редовете им изчезват с CASCADE
    const { rows: files } = await pool.query(
      `SELECT t.file_name AS "fileName"
       FROM reservation_tickets t JOIN reservations r ON r.id = t.reservation_id
       WHERE r.id = $1 AND r.trip_id = $2`,
      [reservationId, tripId],
    );

    const result = await pool.query(
      "DELETE FROM reservations WHERE id = $1 AND trip_id = $2",
      [reservationId, tripId],
    );

    if (result.rowCount === 0) {
      return res.sendStatus(404);
    }
    await Promise.all(files.map((row) => removeFile(row.fileName)));
    return res.sendStatus(204);
  } catch (error) {
    console.error("Error deleting reservation:", error);
    return res
      .status(500)
      .json({ message: "Could not delete the reservation." });
  }
});

// Качва една снимка. Полета във формата: ticket (файлът), title, fileName
router.post<ReservationParams>(
  "/:reservationId/tickets",
  uploadTicket,
  async (req, res) => {
    const file = req.file;

    // multer вече е записал файла, затова при отказ го трием
    const fail = async (status: number, message: string) => {
      await removeFile(file?.filename);
      return res.status(status).json({ message });
    };

    try {
      const reservationId = Number(req.params.reservationId);
      const tripId = Number(req.params.tripId);

      if (!file)
        return res.status(400).json({ message: "Please choose a photo." });
      if (!Number.isInteger(reservationId))
        return fail(404, "Reservation not found.");

      const title =
        typeof req.body?.title === "string" ? req.body.title.trim() : "";
      if (title.length > 120)
        return fail(400, "Title must be up to 120 characters.");

      // името идва от клиента, защото multer разваля кирилицата в originalname
      const sentName =
        typeof req.body?.fileName === "string" ? req.body.fileName.trim() : "";
      const originalName = (sentName || file.originalname).slice(0, 255);

      const { rows: info } = await pool.query(
        `SELECT r.category,
              (SELECT count(*)::int FROM reservation_tickets t WHERE t.reservation_id = r.id) AS count
       FROM reservations r WHERE r.id = $1 AND r.trip_id = $2`,
        [reservationId, tripId],
      );

      if (info.length === 0) return fail(404, "Reservation not found.");
      if (!TICKET_CATEGORIES.includes(info[0].category)) {
        return fail(
          400,
          "Photos can only be attached to transport and event reservations.",
        );
      }
      if (info[0].count >= MAX_TICKETS) {
        return fail(400, `You can attach up to ${MAX_TICKETS} photos.`);
      }

      await pool.query(
        `INSERT INTO reservation_tickets (reservation_id, title, file_name, original_name)
       VALUES ($1, $2, $3, $4)`,
        [reservationId, title, file.filename, originalName],
      );
      return res.status(201).json(await loadReservation(reservationId, tripId));
    } catch (error) {
      console.error("Error uploading ticket:", error);
      return fail(500, "Could not save the photo.");
    }
  },
);

// Връща самата снимка (само на собственика на екскурзията)
router.get<TicketParams>(
  "/:reservationId/tickets/:ticketId",
  async (req, res) => {
    try {
      const ticketId = Number(req.params.ticketId);
      const reservationId = Number(req.params.reservationId);

      if (!Number.isInteger(ticketId) || !Number.isInteger(reservationId)) {
        return res.sendStatus(404);
      }

      const { rows } = await pool.query(
        `SELECT t.file_name AS "fileName"
       FROM reservation_tickets t JOIN reservations r ON r.id = t.reservation_id
       WHERE t.id = $1 AND r.id = $2 AND r.trip_id = $3`,
        [ticketId, reservationId, Number(req.params.tripId)],
      );

      if (rows.length === 0) {
        return res.sendStatus(404);
      }

      res.set("X-Content-Type-Options", "nosniff");
      return res.sendFile(
        join(UPLOAD_DIR, basename(rows[0].fileName)),
        (error) => {
          if (error && !res.headersSent) res.sendStatus(404);
        },
      );
    } catch (error) {
      console.error("Error loading ticket:", error);
      return res.status(500).json({ message: "Could not load the photo." });
    }
  },
);

// Сменя заглавието на снимката
router.patch<TicketParams>(
  "/:reservationId/tickets/:ticketId",
  async (req, res) => {
    try {
      const ticketId = Number(req.params.ticketId);
      const reservationId = Number(req.params.reservationId);
      const tripId = Number(req.params.tripId);

      if (!Number.isInteger(ticketId) || !Number.isInteger(reservationId)) {
        return res.sendStatus(404);
      }

      const rawTitle = req.body?.title;
      const title = typeof rawTitle === "string" ? rawTitle.trim() : null;
      if (title === null || title.length > 120) {
        return res
          .status(400)
          .json({ message: "Title must be up to 120 characters." });
      }

      const result = await pool.query(
        `UPDATE reservation_tickets t SET title = $1
       FROM reservations r
       WHERE t.id = $2 AND t.reservation_id = r.id AND r.id = $3 AND r.trip_id = $4`,
        [title, ticketId, reservationId, tripId],
      );

      if (result.rowCount === 0) {
        return res.sendStatus(404);
      }
      return res.json(await loadReservation(reservationId, tripId));
    } catch (error) {
      console.error("Error updating ticket:", error);
      return res.status(500).json({ message: "Could not update the photo." });
    }
  },
);

// Изтрива една снимка
router.delete<TicketParams>(
  "/:reservationId/tickets/:ticketId",
  async (req, res) => {
    try {
      const ticketId = Number(req.params.ticketId);
      const reservationId = Number(req.params.reservationId);
      const tripId = Number(req.params.tripId);

      if (!Number.isInteger(ticketId) || !Number.isInteger(reservationId)) {
        return res.sendStatus(404);
      }

      const { rows } = await pool.query(
        `DELETE FROM reservation_tickets t USING reservations r
       WHERE t.id = $1 AND t.reservation_id = r.id AND r.id = $2 AND r.trip_id = $3
       RETURNING t.file_name AS "fileName"`,
        [ticketId, reservationId, tripId],
      );

      if (rows.length === 0) {
        return res.sendStatus(404);
      }
      await removeFile(rows[0].fileName);
      return res.json(await loadReservation(reservationId, tripId));
    } catch (error) {
      console.error("Error removing ticket:", error);
      return res.status(500).json({ message: "Could not remove the photo." });
    }
  },
);

export default router;
