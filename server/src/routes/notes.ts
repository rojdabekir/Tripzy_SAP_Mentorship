import { Router } from "express";
import { pool } from "../db";
import { requireAuth } from "../middleware/auth";

interface TripParams {
  tripId: string;
}

interface NoteParams extends TripParams {
  noteId: string;
}

// mergeParams позволява да се чете :tripId от адреса, към който е закачен router-ът
const router = Router({ mergeParams: true });

const FIELDS = `id, title, content, created_at AS "createdAt", updated_at AS "updatedAt"`;

const isValidTitle = (title: unknown): title is string =>
  typeof title === "string" && title.trim().length <= 120;

const isValidContent = (content: unknown): content is string =>
  typeof content === "string" &&
  content.trim().length > 0 &&
  content.trim().length <= 5000;

// Проверява, че пътуването е на влезлия потребител, преди всеки маршрут
router.use(requireAuth, async (req, res, next) => {
  try {
    const tripId = Number(req.params.tripId);

    if (!Number.isInteger(tripId)) {
      return res.sendStatus(404);
    }

    const { rowCount } = await pool.query(
      "SELECT 1 FROM trips WHERE id = $1 AND user_id = $2",
      [tripId, req.user!.userId],
    );

    if (!rowCount) {
      return res.sendStatus(404);
    }
    return next();
  } catch (error) {
    console.error("Error checking trip ownership:", error);
    return res.status(500).json({ message: "Something went wrong." });
  }
});

router.get<TripParams>("/", async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT ${FIELDS} FROM notes WHERE trip_id = $1 ORDER BY created_at DESC, id DESC`,
      [Number(req.params.tripId)],
    );
    res.json(rows);
  } catch (error) {
    console.error("Error loading notes:", error);
    res.status(500).json({ message: "Could not load the notes." });
  }
});

router.post<TripParams>("/", async (req, res) => {
  try {
    const { title = "", content } = req.body ?? {};

    if (!isValidTitle(title) || !isValidContent(content)) {
      return res.status(400).json({
        message:
          "Please write a note (up to 5000 characters) with a title of up to 120.",
      });
    }

    const { rows } = await pool.query(
      `INSERT INTO notes (trip_id, title, content)
       VALUES ($1, $2, $3)
       RETURNING ${FIELDS}`,
      [Number(req.params.tripId), title.trim(), content.trim()],
    );
    return res.status(201).json(rows[0]);
  } catch (error) {
    console.error("Error adding note:", error);
    return res.status(500).json({ message: "Could not add the note." });
  }
});

// PATCH: променя заглавие и/или текст, и обновява updated_at
router.patch<NoteParams>("/:noteId", async (req, res) => {
  try {
    const noteId = Number(req.params.noteId);
    const { title, content } = req.body ?? {};

    const invalid =
      !Number.isInteger(noteId) ||
      (title === undefined && content === undefined) ||
      (title !== undefined && !isValidTitle(title)) ||
      (content !== undefined && !isValidContent(content));

    if (invalid) {
      return res.status(400).json({ message: "Invalid note data." });
    }

    const { rows } = await pool.query(
      `UPDATE notes
       SET title = COALESCE($1, title),
           content = COALESCE($2, content),
           updated_at = now()
       WHERE id = $3 AND trip_id = $4
       RETURNING ${FIELDS}`,
      [
        title?.trim() ?? null,
        content?.trim() ?? null,
        noteId,
        Number(req.params.tripId),
      ],
    );

    if (rows.length === 0) {
      return res.sendStatus(404);
    }
    return res.json(rows[0]);
  } catch (error) {
    console.error("Error updating note:", error);
    return res.status(500).json({ message: "Could not update the note." });
  }
});

router.delete<NoteParams>("/:noteId", async (req, res) => {
  try {
    const noteId = Number(req.params.noteId);

    if (!Number.isInteger(noteId)) {
      return res.sendStatus(404);
    }

    const result = await pool.query(
      "DELETE FROM notes WHERE id = $1 AND trip_id = $2",
      [noteId, Number(req.params.tripId)],
    );

    return res.sendStatus(result.rowCount === 0 ? 404 : 204);
  } catch (error) {
    console.error("Error deleting note:", error);
    return res.status(500).json({ message: "Could not delete the note." });
  }
});

export default router;
