import { Router } from "express";
import { pool } from "../db";
import { requireAuth } from "../middleware/auth";

const router = Router();

router.get("/me", requireAuth, async (req, res) => {
  try {
    const userId = req.user!.userId;

    const { rows } = await pool.query(
      `SELECT
         id,
         first_name AS "firstName",
         last_name AS "lastName",
         email,
         bio,
         avatar
       FROM users
       WHERE id = $1`,
      [userId],
    );

    if (rows.length === 0) {
      res.sendStatus(404);
      return;
    }

    res.json(rows[0]);
  } catch (error) {
    console.error("Get current user error:", error);
    res.status(500).json({
      message: "Could not load user profile.",
    });
  }
});

export default router;
