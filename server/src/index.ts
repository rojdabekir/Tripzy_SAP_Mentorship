import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import { pool } from './db';

const app = express();
app.use(cors({ origin: 'http://localhost:4200' }));
app.use(express.json());

// Проверка, че сървърът достига базата
app.get('/health', async (_req, res) => {
  const result = await pool.query('SELECT NOW() AS now');
  res.json(result.rows[0]);
});

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => console.log(`API listening on http://localhost:${port}`));
