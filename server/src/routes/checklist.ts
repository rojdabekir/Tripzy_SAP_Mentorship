import { Router } from "express";
import { pool } from "../db";
import { requireAuth } from "../middleware/auth";

interface TripParams {
  tripId: string;
}

interface ItemParams extends TripParams {
  itemId: string;
}

// mergeParams позволява да се чете :tripId от адреса, към който е закачен router-ът
const router = Router({ mergeParams: true });

const CATEGORIES = [
  "documents",
  "clothing",
  "toiletries",
  "health",
  "electronics",
  "money",
  "other",
];
const FIELDS = "id, item, category, checked";

// Един middleware проверява, че пътуването е на влезлия потребител, преди всеки маршрут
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
      `SELECT ${FIELDS} FROM checklist_items WHERE trip_id = $1 ORDER BY id`,
      [Number(req.params.tripId)],
    );
    res.json(rows);
  } catch (error) {
    console.error("Error loading checklist:", error);
    res.status(500).json({ message: "Could not load the checklist." });
  }
});

router.post<TripParams>("/", async (req, res) => {
  try {
    const { item, category = "other" } = req.body ?? {};

    if (typeof item !== "string" || !item.trim() || item.trim().length > 200) {
      return res
        .status(400)
        .json({ message: "Please enter an item (up to 200 characters)." });
    }
    if (!CATEGORIES.includes(category)) {
      return res.status(400).json({ message: "Invalid category." });
    }

    const { rows } = await pool.query(
      `INSERT INTO checklist_items (trip_id, item, category)
       VALUES ($1, $2, $3)
       RETURNING ${FIELDS}`,
      [Number(req.params.tripId), item.trim(), category],
    );
    return res.status(201).json(rows[0]);
  } catch (error) {
    console.error("Error adding checklist item:", error);
    return res.status(500).json({ message: "Could not add the item." });
  }
});

// PATCH: променя само подадените полета (отметка, текст или категория)
router.patch<ItemParams>("/:itemId", async (req, res) => {
  try {
    const itemId = Number(req.params.itemId);
    const { item, category, checked } = req.body ?? {};

    const invalid =
      !Number.isInteger(itemId) ||
      (item === undefined && category === undefined && checked === undefined) ||
      (item !== undefined &&
        (typeof item !== "string" ||
          !item.trim() ||
          item.trim().length > 200)) ||
      (category !== undefined && !CATEGORIES.includes(category)) ||
      (checked !== undefined && typeof checked !== "boolean");

    if (invalid) {
      return res.status(400).json({ message: "Invalid checklist item data." });
    }

    const { rows } = await pool.query(
      `UPDATE checklist_items
       SET item = COALESCE($1, item),
           category = COALESCE($2, category),
           checked = COALESCE($3, checked)
       WHERE id = $4 AND trip_id = $5
       RETURNING ${FIELDS}`,
      [
        item?.trim() ?? null,
        category ?? null,
        checked ?? null,
        itemId,
        Number(req.params.tripId),
      ],
    );

    if (rows.length === 0) {
      return res.sendStatus(404);
    }
    return res.json(rows[0]);
  } catch (error) {
    console.error("Error updating checklist item:", error);
    return res.status(500).json({ message: "Could not update the item." });
  }
});

router.delete<ItemParams>("/:itemId", async (req, res) => {
  try {
    const itemId = Number(req.params.itemId);

    if (!Number.isInteger(itemId)) {
      return res.sendStatus(404);
    }

    const result = await pool.query(
      "DELETE FROM checklist_items WHERE id = $1 AND trip_id = $2",
      [itemId, Number(req.params.tripId)],
    );

    return res.sendStatus(result.rowCount === 0 ? 404 : 204);
  } catch (error) {
    console.error("Error deleting checklist item:", error);
    return res.status(500).json({ message: "Could not delete the item." });
  }
});

export default router;
