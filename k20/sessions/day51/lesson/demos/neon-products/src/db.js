import pg from "pg";

if (!process.env.DATABASE_URL) {
  throw new Error("Thiếu DATABASE_URL trong file .env");
}

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});
