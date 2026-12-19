import { Router } from "express";
import { pool } from "../db";
import { requireAuth } from "../middleware/auth";

interface TripParams {
  tripId: string;
}

interface BudgetParams extends TripParams {
  itemId: string;
}

interface BudgetData {
  item: string;
  category: string;
  price: number;
}

// mergeParams позволява да се чете :tripId от адреса, към който е закачен router-ът
const router = Router({ mergeParams: true });

// price е NUMERIC, но setTypeParser(1700, parseFloat) в db.ts го връща като число
const FIELDS = `id, item, category, price`;

// трябва да съвпада с CHECK в базата и с модела в Angular
const CATEGORIES = [
  "transport",
  "accommodation",
  "food",
  "souvenirs",
  "clothes",
  "activities",
  "tickets",
  "insurance",
  "fees",
  "other",
];

// Връща или валидни данни, или текст на грешката
function parseBudgetItem(body: unknown): BudgetData | string {
  const { item, category, price } = (body ?? {}) as Record<string, unknown>;

  if (
    typeof item !== "string" ||
    item.trim().length === 0 ||
    item.trim().length > 120
  ) {
    return "Item is required (up to 120 characters).";
  }
  if (typeof category !== "string" || !CATEGORIES.includes(category)) {
    return "Invalid category.";
  }
  // не повече от 2 цифри след запетаята и в рамките на NUMERIC(10, 2)
  if (
    typeof price !== "number" ||
    !Number.isFinite(price) ||
    price < 0 ||
    price > 99999999.99 ||
    Number(price.toFixed(2)) !== price
  ) {
    return "Price must be a number from 0, with up to 2 decimal places.";
  }

  return { item: item.trim(), category, price };
}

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
      `SELECT ${FIELDS} FROM budget_items WHERE trip_id = $1 ORDER BY id DESC`,
      [Number(req.params.tripId)],
    );
    res.json(rows);
  } catch (error) {
    console.error("Error loading budget items:", error);
    res.status(500).json({ message: "Could not load the budget." });
  }
});

router.post<TripParams>("/", async (req, res) => {
  try {
    const parsed = parseBudgetItem(req.body);
    if (typeof parsed === "string") {
      return res.status(400).json({ message: parsed });
    }

    const { rows } = await pool.query(
      `INSERT INTO budget_items (trip_id, item, category, price)
       VALUES ($1, $2, $3, $4)
       RETURNING ${FIELDS}`,
      [Number(req.params.tripId), parsed.item, parsed.category, parsed.price],
    );
    return res.status(201).json(rows[0]);
  } catch (error) {
    console.error("Error adding budget item:", error);
    return res.status(500).json({ message: "Could not add the expense." });
  }
});

// PATCH: клиентът праща всички полета
router.patch<BudgetParams>("/:itemId", async (req, res) => {
  try {
    const itemId = Number(req.params.itemId);

    if (!Number.isInteger(itemId)) {
      return res.sendStatus(404);
    }

    const parsed = parseBudgetItem(req.body);
    if (typeof parsed === "string") {
      return res.status(400).json({ message: parsed });
    }

    const { rows } = await pool.query(
      `UPDATE budget_items
       SET item = $1, category = $2, price = $3
       WHERE id = $4 AND trip_id = $5
       RETURNING ${FIELDS}`,
      [
        parsed.item,
        parsed.category,
        parsed.price,
        itemId,
        Number(req.params.tripId),
      ],
    );

    if (rows.length === 0) {
      return res.sendStatus(404);
    }
    return res.json(rows[0]);
  } catch (error) {
    console.error("Error updating budget item:", error);
    return res.status(500).json({ message: "Could not update the expense." });
  }
});

router.delete<BudgetParams>("/:itemId", async (req, res) => {
  try {
    const itemId = Number(req.params.itemId);

    if (!Number.isInteger(itemId)) {
      return res.sendStatus(404);
    }

    const result = await pool.query(
      "DELETE FROM budget_items WHERE id = $1 AND trip_id = $2",
      [itemId, Number(req.params.tripId)],
    );

    return res.sendStatus(result.rowCount === 0 ? 404 : 204);
  } catch (error) {
    console.error("Error deleting budget item:", error);
    return res.status(500).json({ message: "Could not delete the expense." });
  }
});

export default router;
