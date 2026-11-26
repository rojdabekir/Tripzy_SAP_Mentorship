import { Router } from 'express';
import { CURRENT_USER_ID } from '../config';
import { pool } from '../db';

const router = Router();

router.get('/', async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT first_name AS "firstName",
            last_name  AS "lastName",
            email, bio, avatar
     FROM users
     WHERE id = $1`,
    [CURRENT_USER_ID],
  );

  if (rows.length === 0) {
    res.sendStatus(404);
    return;
  }
  res.json(rows[0]);
});

export default router;
