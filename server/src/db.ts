import "dotenv/config";
import pg from "pg";

pg.types.setTypeParser(1082, (value) => value);
pg.types.setTypeParser(1700, (value) => parseFloat(value));

console.log(process.env.DATABASE_URL);

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
